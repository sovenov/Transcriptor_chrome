// Optional test using an unpacked copy of the former extension. All writes
// happen in a fresh temporary profile and extension directory, never the source.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { cp, mkdtemp, readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");
const previous = process.env.OLD_EXT_DIR;
if (!previous) throw new Error("Set OLD_EXT_DIR to an unpacked Transcriptor 1.4.3 directory");
const current = path.resolve(process.env.EXT_DIR || "dist");
const dir = await mkdtemp(path.join(tmpdir(), "transcriptor-upgrade-"));
const ext = path.join(dir, "extension");
const profile = path.join(dir, "profile");
const legacyKey = "trans_criptirator_state_v2";
const copy = from => cp(from, ext, { recursive: true, filter: name => !name.endsWith(".zip") });
const manifest = async folder => JSON.parse(await readFile(path.join(folder, "manifest.json"), "utf8"));
let origin;

async function launch(test) {
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROME_PATH, headless: true, offline: true, chromiumSandbox: true,
    ignoreDefaultArgs: ["--disable-extensions"], locale: "ru-RU",
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext,
      "--disable-background-networking", "--disable-component-update", "--use-fake-device-for-media-stream"],
  });
  try {
    const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker");
    const url = sw.url().slice(0, sw.url().lastIndexOf("/"));
    assert.equal(sw.url(), url + "/" + (await manifest(ext)).background.service_worker);
    if (!origin) origin = url;
    assert.equal(url, origin);
    const version = await sw.evaluate(() => chrome.runtime.getManifest().version);
    assert.equal(version, (await manifest(ext)).version);
    const page = await ctx.newPage();
    await page.goto(origin + "/sidepanel.html");
    await page.waitForSelector("#status:not(:empty)");
    console.log("Supermium", ctx.browser().version(), version, url);
    await test(page);
  } finally {
    await ctx.close();
  }
}

const sample = [
  { time: "08:21:40", text: "Проверка истории до обновления" },
  { time: "08:22:03", text: "Перевірка другої сесії" },
];
const saved = page => page.evaluate(async () => {
  const reply = await chrome.runtime.sendMessage({ type: "history-read" });
  if (!reply?.ok) throw new Error("History not readable");
  return JSON.parse(reply.value);
});

assert.equal((await manifest(previous)).version, "1.4.3");
await copy(previous);
let before;
await launch(async page => {
  await page.locator("#newSession").click();
  before = await page.evaluate(({ legacyKey, sample }) => {
    const value = JSON.parse(localStorage.getItem(legacyKey));
    value.sessions.forEach((s, i) => s.lines.push(sample[i]));
    value.lang = "ru-RU";
    value.audioMode = "virtual-mic";
    localStorage.setItem(legacyKey, JSON.stringify(value));
    return value;
  }, { legacyKey, sample });
  assert.equal(before.sessions.length, 2);
  await page.reload();
  await page.getByText(sample[1].text, { exact: false }).first().waitFor();
  console.log("Two legacy sessions saved");
});
await unlink(path.join(ext, "background.js"));
await unlink(path.join(ext, "mic-permission.html"));
await unlink(path.join(ext, "mic-permission.js"));
await copy(current);

const readAtRest = page => page.evaluate(async legacyKey => {
  const req = request => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const db = await req(indexedDB.open("transcriptor-history"));
  const store = db.transaction("history").objectStore("history");
  const [key, record] = await Promise.all([req(store.get("key")), req(store.get("state"))]);
  db.close();
  return {
    legacy: localStorage.getItem(legacyKey),
    secret: key.type, extractable: key.extractable, algorithm: key.algorithm.name,
    length: key.algorithm.length, format: record.format, ivLength: record.iv.byteLength,
    encrypted: record.ciphertext instanceof ArrayBuffer && record.ciphertext.byteLength > 16,
    fields: Object.keys(record).sort(), bytes: new TextDecoder().decode(record.ciphertext),
  };
}, legacyKey);

await launch(async page => {
  await page.locator("#lines").getByText(sample[1].text, { exact: false }).first().waitFor();
  const next = await saved(page);
  assert.deepEqual(next.sessions, before.sessions);
  assert.equal(next.activeSessionId, before.activeSessionId);
  assert.equal(next.lang, before.lang);
  assert.equal(next.audioMode, "tab");
  const { bytes, ...meta } = await readAtRest(page);
  assert.deepEqual(meta, {
    legacy: null, secret: "secret", extractable: false, algorithm: "AES-GCM",
    length: 256, format: 1, ivLength: 12, encrypted: true, fields: ["ciphertext", "format", "iv"],
  });
  for (const line of sample) assert.equal(bytes.includes(line.text), false);
  console.log("Verified migration, non-extractable key, encrypted record and legacy removal");
  await page.locator("#sessionTabs button").first().click();
  await page.locator("#lines").getByText(sample[0].text, { exact: false }).first().waitFor();
  await page.close();
});

await launch(async page => {
  await page.locator("#lines").getByText(sample[0].text, { exact: false }).first().waitFor();
  const after = await saved(page);
  assert.equal(after.activeSessionId, before.sessions[0].id);
  assert.deepEqual(after.sessions, before.sessions);
  assert.equal((await readAtRest(page)).legacy, null);
  console.log("All sessions and last selection survived restart");
  // An interrupted or conflicting legacy import must not replace either copy.
  const conflicting = JSON.stringify({ sessions: [], activeSessionId: "different" });
  await page.evaluate(([name, value]) => localStorage.setItem(name, value), [legacyKey, conflicting]);
  await page.reload();
  await page.waitForSelector("#status.error");
  assert.equal(await page.locator("#start").isDisabled(), true);
  assert.equal((await readAtRest(page)).legacy, conflicting);
  assert.deepEqual(await saved(page), after);
  console.log("Conflicting import preserved both copies and blocked new writes");

  // Simulate an interrupted import with an already verified matching copy.
  await page.evaluate(([name, value]) => localStorage.setItem(name, value), [legacyKey, JSON.stringify(after)]);
  await page.reload();
  await page.waitForSelector("#lines .line");
  assert.equal((await readAtRest(page)).legacy, null);
  assert.deepEqual(await saved(page), after);
  console.log("Interrupted import recovered with no duplicate sessions");
});
