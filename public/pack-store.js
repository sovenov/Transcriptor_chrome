// Only the language manager writes this database. Workers read one compressed
// model at Start. Opening the panel lists keys without reading the weight data.
const database = "transcriptor-language-packs";
const storeName = "models";
const key = pack => pack.id + ":" + pack.sha256;

async function transaction(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      tx.onabort = () => reject(tx.error);
      const request = operation(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request.result);
    });
  } finally {
    db.close();
  }
}

export async function installedPackIds(packs) {
  const keys = new Set(await transaction("readonly", store => store.getAllKeys()));
  return new Set(packs.filter(pack => keys.has(key(pack))).map(pack => pack.id));
}

export async function verifyPack(pack, buffer) {
  if (buffer?.byteLength !== pack.bytes) throw new Error("packInvalid");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
  const hash = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  if (hash !== pack.sha256) throw new Error("packInvalid");
}

// Delete older revisions of this same pack only when its replacement is ready.
// A quota error rolls back both operations.
function revisions(pack) {
  return IDBKeyRange.bound(pack.id + ":", pack.id + ":\uffff");
}

export async function storePack(pack, buffer) {
  await transaction("readwrite", store => {
    store.delete(revisions(pack));
    return store.put(buffer, key(pack));
  });
}

export function removePack(pack) {
  return transaction("readwrite", store => store.delete(revisions(pack)));
}

export async function readPack(pack) {
  const buffer = await transaction("readonly", store => store.get(key(pack)));
  await verifyPack(pack, buffer);
  return buffer;
}
