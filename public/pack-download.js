import { githubCatalog } from "./packs.js";
import { verifyPack } from "./pack-store.js";

const { repository, revision, directory, upstream } = githubCatalog;
const base = `https://raw.githubusercontent.com/${repository}/${revision}/${directory}/`;

// No catalog requests, redirects, cookies or arbitrary download URLs.
export async function downloadPack(id, signal, progress) {
  const pack = githubCatalog.packs.find(item => item.id === id);
  if (!pack) throw new Error("packInvalid");
  const file = pack.id + ".tzf.gz";
  const timeout = new AbortController();
  const options = {
    signal: AbortSignal.any([signal, timeout.signal]),
    credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error",
  };
  let timer;
  function resetTimeout() {
    clearTimeout(timer);
    timer = setTimeout(() => timeout.abort(), 45000);
  }

  resetTimeout();
  try {
    let response = await fetch(base + file, options);
    // The mirror may not have been published yet. The exact same file exists
    // upstream. Never retry a partially received or invalid model elsewhere.
    if (response.status === 404) {
      await response.body?.cancel();
      resetTimeout();
      response = await fetch(upstream + file, options);
    }
    if (!response.ok || !response.body) throw new Error("packNetwork");
    const data = new Uint8Array(pack.bytes);
    const reader = response.body.getReader();
    let offset = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      resetTimeout();
      if (offset + value.length > pack.bytes) {
        await reader.cancel();
        throw new Error("packInvalid");
      }
      data.set(value, offset);
      offset += value.length;
      progress(offset);
    }
    if (offset !== pack.bytes) throw new Error("packInvalid");
    clearTimeout(timer);
    await verifyPack(pack, data.buffer);
    signal.throwIfAborted();
    return data.buffer;
  } finally {
    clearTimeout(timer);
  }
}
