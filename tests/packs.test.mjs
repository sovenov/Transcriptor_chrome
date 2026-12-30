import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { availableLanguages, githubCatalog, findLanguage } from "../public/packs.js";
import { languageName, packDescription } from "../public/language-names.js";
import { downloadPack } from "../public/pack-download.js";
import { verifyPack } from "../public/pack-store.js";
import { restore } from "../public/state.js";

const { repository, revision, directory, upstream, packs } = githubCatalog;
const base = `https://raw.githubusercontent.com/${repository}/${revision}/${directory}/`;

test("only pinned GitHub model directories are allowed in addition to local assets", async () => {
  const manifest = JSON.parse(await readFile("public/manifest.json", "utf8"));
  const policy = manifest.content_security_policy.extension_pages;
  assert.equal(policy.match(/connect-src [^;]+/)[0], "connect-src 'self' " + base + " " + upstream);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(new Set(packs.map(pack => pack.id)).size, 37);
  for (const pack of packs) {
    assert.match(pack.id, /^[a-z-]+$/);
    assert.match(pack.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(pack.bytes) && pack.bytes > 0);
    for (const locale of ["ru", "uk", "en"]) {
      assert.ok(packDescription(pack.codes, locale).label);
      for (const code of pack.codes) assert.ok(languageName(code, locale));
    }
  }
  assert.match(packDescription(["fr", "de"], "ru").keywords, /deutsch/);
});

test("available choices include script variants without duplicates across models", () => {
  const all = new Set(packs.map(pack => pack.id));
  assert.equal(availableLanguages().length, 3);
  const languages = availableLanguages(all);
  assert.equal(languages.length, 94);
  assert.equal(new Set(languages.map(lang => lang.tag)).size, 94);
  assert.equal(findLanguage("en-US", all).packId, "en-ru-uk");
  assert.equal(findLanguage("no-Bokmål", all).packId, "nl-sv-no-da-is-af");
  assert.equal(findLanguage("sr_latn", all).code, "sr_latn");
  assert.equal(findLanguage("fa", all).packId, "fa");
  all.delete("fa");
  assert.equal(findLanguage("fa", all).packId, "en-fa");
});

test("keep a downloaded language while installed and preserve history on removal", () => {
  const saved = { lang: "fr", audioMode: "both", sessions: [{ lines: [{ text: "Bonjour" }] }] };
  const loaded = restore(saved, "ru-RU", "Session", new Set(["fr-de"]));
  assert.equal(loaded.lang, "fr");
  const after = restore(loaded, "ru-RU", "Session", new Set());
  assert.equal(after.lang, "ru-RU");
  assert.equal(after.audioMode, "both");
  assert.deepEqual(after.sessions, loaded.sessions);
});

test("an unknown ID, a partial response and a checksum mismatch cannot install", async t => {
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    urls.push(url);
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    return new Response("truncated");
  });
  const signal = new AbortController().signal;
  await assert.rejects(downloadPack("../test", signal, () => {}), /packInvalid/);
  assert.equal(urls.length, 0);
  await assert.rejects(downloadPack("fr-de", signal, () => {}), /packInvalid/);
  assert.deepEqual(urls, [base + "fr-de.tzf.gz"]);
  await assert.rejects(verifyPack({ bytes: 2, sha256: "0".repeat(64) }, new Uint8Array(2)), /packInvalid/);
});

test("only a missing mirror falls back to the same pinned upstream file", async t => {
  const urls = [];
  t.mock.method(globalThis, "fetch", async url => {
    urls.push(url);
    return new Response(null, { status: urls.length === 1 ? 404 : 503 });
  });
  await assert.rejects(downloadPack("be", new AbortController().signal, () => {}), /packNetwork/);
  assert.deepEqual(urls, [base + "be.tzf.gz", upstream + "be.tzf.gz"]);
  await assert.rejects(downloadPack("be", new AbortController().signal, () => {}), /packNetwork/);
  assert.equal(urls.length, 3);
});
