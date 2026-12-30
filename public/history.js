// The key and authenticated ciphertext stay in the extension's own IndexedDB.
// The non-extractable key is usable by this browser profile without a password.
const storeName = "history";
const format = 1;
const encoder = new TextEncoder();
const additionalData = encoder.encode("Transcriptor history v1");

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("transcriptor-history", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function snapshot(db, includeData) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName);
    const store = tx.objectStore(storeName);
    const key = store.get("key");
    // For regular saves, check that the old record exists without reading it.
    const data = includeData ? store.get("state") : store.getKey("state");
    tx.onabort = () => reject(tx.error);
    tx.oncomplete = () => {
      if ((key.result === undefined) !== (data.result === undefined)) {
        reject(new Error("Incomplete history"));
      } else resolve({ key: key.result, data: data.result });
    };
  });
}

export async function seal(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData }, key, encoder.encode(value),
  );
  return { format, iv, ciphertext };
}

export async function unseal(key, data) {
  if (data.format !== format) throw new Error("Unsupported history format");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.iv, additionalData }, key, data.ciphertext,
  );
  return new TextDecoder("utf-8", { fatal: true }).decode(plain);
}

async function save(db, value, existingKey) {
  if (typeof value !== "string" || !Array.isArray(JSON.parse(value)?.sessions)) {
    throw new Error("Invalid session data");
  }
  const key = existingKey || await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
  const record = await seal(key, value);
  // Commit both records atomically. Quota failures keep the last good state.
  await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite", { durability: "strict" });
    const store = tx.objectStore(storeName);
    tx.onabort = () => reject(tx.error);
    tx.oncomplete = () => resolve();
    if (!existingKey) store.add(key, "key");
    store.put(record, "state");
  });
}

// Only the background worker calls this, in message order. For an upgrade,
// verify a fresh read from disk before letting the panel remove the legacy key.
export async function historyOperation({ type, value, legacy }) {
  const db = await openDatabase();
  try {
    if (type === "history-write") {
      const { key } = await snapshot(db, false);
      await save(db, value, key);
      return;
    }
    let { key, data } = await snapshot(db, true);
    if (!key && legacy != null) {
      await save(db, legacy);
      ({ key, data } = await snapshot(db, true));
    }
    if (!key) return null;
    const text = await unseal(key, data);
    if (legacy != null && legacy !== text) throw new Error("Conflicting history");
    return text;
  } finally {
    db.close();
  }
}
