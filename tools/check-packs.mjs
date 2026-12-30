// Optional full-checkout validation. No network or browser is needed.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { availableLanguages, bundledPack, githubCatalog } from "../public/packs.js";
import { verifyPack } from "../public/pack-store.js";

const extras = githubCatalog.packs;
const files = (await readdir("language-packs")).filter(file => file.endsWith(".tzf.gz"));
assert.deepEqual(files.sort(), extras.map(pack => pack.id + ".tzf.gz").sort());
const wasm = await WebAssembly.compile(await readFile("public/tinyasr/tinyasr.wasm"));
const vad = gunzipSync(await readFile("public/tinyasr/silero_vad.onnx.gz"));

async function check(weights, codes) {
  const { exports: api } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } });
  function put(bytes) {
    const ptr = api.tinyasr_alloc(bytes.length);
    new Uint8Array(api.memory.buffer, ptr, bytes.length).set(bytes);
    return ptr;
  }
  function read(ptr) {
    const view = new Uint8Array(api.memory.buffer, ptr);
    return new TextDecoder().decode(view.subarray(0, view.indexOf(0)));
  }
  const error = api.tinyasr_alloc(512);
  const model = api.tinyasr_load(put(weights), weights.length, put(vad), vad.length, error, 512);
  if (!model) throw new Error(read(error));
  const actual = Array.from({ length: api.tinyasr_lang_count(model) }, (_, i) => read(api.tinyasr_lang(model, i)));
  assert.deepEqual(actual.sort(), [...codes].sort());
  for (const code of codes) {
    const ptr = put(Buffer.from(code + "\0"));
    const session = api.tinyasr_session_new(model, ptr, api.tinyasr_clock(), 4, 1, error, 512);
    if (!session) throw new Error(code + " " + read(error));
    api.tinyasr_session_free(session);
  }
  api.tinyasr_free(model);
}

await check(gunzipSync(await readFile("public/" + bundledPack.file)), bundledPack.languages.map(l => l.code));
for (const pack of extras) {
  const data = await readFile("language-packs/" + pack.id + ".tzf.gz");
  await verifyPack(pack, data);
  await check(gunzipSync(data), pack.codes);
  console.log(pack.id, "OK");
}
const languages = availableLanguages(new Set(extras.map(pack => pack.id)));
console.log(extras.length + 1, "models,", languages.length, "distinct recognition options");
