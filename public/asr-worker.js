import { bundledPack, githubCatalog } from "./packs.js";
import { readPack } from "./pack-store.js";

// A dedicated worker owns one model and one recognition session. Terminating
// the worker on Stop also releases the entire WebAssembly linear memory.
let api, model, session, pcm;
const decoder = new TextDecoder();
const blockSamples = 640;

async function localFile(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path + " (" + response.status + ")");
  if (!path.endsWith(".gz")) return response.arrayBuffer();
  return decompress(response.body);
}

function decompress(stream) {
  const decompressed = stream.pipeThrough(new DecompressionStream("gzip"));
  return new Response(decompressed).arrayBuffer();
}

// Use the faster INT4 kernels when the browser supports Relaxed SIMD.
// Both modules use the same bounded streaming decoder and model.
async function loadRuntime() {
  const optimized = await localFile("tinyasr/tinyasr-relaxed.wasm");
  if (WebAssembly.validate(optimized)) return optimized;
  return localFile("tinyasr/tinyasr.wasm");
}

// Read the current buffer after each allocation, since WASM memory can grow.
function put(bytes) {
  const ptr = api.tinyasr_alloc(bytes.byteLength);
  new Uint8Array(api.memory.buffer, ptr, bytes.byteLength).set(new Uint8Array(bytes));
  return ptr;
}

function stringAt(ptr) {
  if (!ptr) throw new Error("TinyASR returned no data");
  const memory = new Uint8Array(api.memory.buffer);
  const end = memory.indexOf(0, ptr);
  if (end < 0) throw new Error("Invalid TinyASR response");
  return decoder.decode(memory.subarray(ptr, end));
}

async function loadWeights(packId, code) {
  if (packId === bundledPack.id && bundledPack.languages.some(l => l.code === code)) {
    return localFile(bundledPack.file);
  }
  const pack = githubCatalog.packs.find(item => item.id === packId && item.codes.includes(code));
  if (!pack) throw new Error("Unknown language");
  try {
    const buffer = await readPack(pack);
    return await decompress(new Response(buffer).body);
  } catch {
    throw new Error("packReadError");
  }
}

async function initialize(code, packId) {
  const [wasm, weights, vad] = await Promise.all([
    loadRuntime(),
    loadWeights(packId, code),
    localFile("tinyasr/silero_vad.onnx.gz"),
  ]);
  const { instance } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } });
  api = instance.exports;
  const asrPtr = put(weights);
  const vadPtr = put(vad);
  const error = api.tinyasr_alloc(512);
  model = api.tinyasr_load(asrPtr, weights.byteLength, vadPtr, vad.byteLength, error, 512);
  api.tinyasr_dealloc(asrPtr, weights.byteLength);
  api.tinyasr_dealloc(vadPtr, vad.byteLength);
  if (!model) throw new Error(stringAt(error));

  const lang = new TextEncoder().encode(code + "\0");
  const langPtr = put(lang);
  // Cheap live hypotheses, beam 4 for long-speech checkpoints and final text.
  const lowCpu = 1;
  session = api.tinyasr_session_new(model, langPtr, api.tinyasr_clock(), 4, lowCpu, error, 512);
  api.tinyasr_dealloc(langPtr, lang.byteLength);
  if (!session) throw new Error(stringAt(error));
  api.tinyasr_dealloc(error, 512);
  pcm = api.tinyasr_alloc(blockSamples * 4);
  postMessage({ type: "ready" });
}

function emit(ptr) {
  const events = JSON.parse(stringAt(ptr));
  if (events.length) postMessage({ type: "events", events });
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "start") {
      await initialize(data.code, data.packId);
    } else if (data.type === "audio") {
      new Float32Array(api.memory.buffer, pcm, blockSamples).set(data.samples);
      emit(api.tinyasr_session_push(session, pcm, data.samples.length));
      postMessage({ type: "consumed" });
    } else if (data.type === "finish") {
      emit(api.tinyasr_session_finish(session));
      api.tinyasr_dealloc(pcm, blockSamples * 4);
      api.tinyasr_session_free(session);
      api.tinyasr_free(model);
      postMessage({ type: "done" });
    }
  } catch (error) {
    postMessage({ type: "error", message: error.message, packError: error.message === "packReadError" });
  }
};
