import { test } from "node:test";
import assert from "node:assert/strict";
import { seal, unseal } from "../public/history.js";

function newKey() {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

test("encrypted history round-trips arbitrary text and uses a fresh IV for each save", async () => {
  const key = await newKey();
  const value = JSON.stringify({ sessions: [{ name: "Сесія", lines: [{ text: "Привет! 你好 🌈" }] }] });
  const a = await seal(key, value);
  const b = await seal(key, value);
  assert.equal(a.iv.byteLength, 12);
  assert.notDeepEqual(a.iv, b.iv);
  assert.notDeepEqual(a.ciphertext, b.ciphertext);
  assert.equal(await unseal(key, a), value);
  assert.equal(await unseal(structuredClone(key), structuredClone(b)), value);
});

test("unreadable history is rejected instead of becoming an empty session", async () => {
  const key = await newKey();
  const record = await seal(key, '{"sessions":[]}');
  await assert.rejects(unseal(await newKey(), record));
  await assert.rejects(unseal(key, { ...record, format: 999 }));
  new Uint8Array(record.ciphertext)[0] ^= 1;
  await assert.rejects(unseal(key, record));
});
