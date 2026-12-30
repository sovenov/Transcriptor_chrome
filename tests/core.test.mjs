import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import vm from "node:vm";
import { restore, applyEvents } from "../public/state.js";
import { bundledPack, githubCatalog } from "../public/packs.js";

test("migrate v1 history without reusing obsolete microphone settings", () => {
  const line = { time: "18:15:12", text: "Остаться в истории" };
  const state = restore({
    lang: "fr-FR", audioMode: "virtual-mic", outputSinkId: "previous",
    sessions: [{ id: "a", lines: [] }, { id: "b", lines: [line] }],
    activeSessionId: "b", controlsVisible: false,
  }, "ru-RU", "Сессия");
  assert.equal(state.activeSessionId, "b");
  assert.equal(state.audioMode, "tab");
  assert.equal(state.format, "timed");
  assert.equal(state.lang, "ru-RU");
  assert.equal(state.controlsVisible, false);
  assert.deepEqual(state.sessions[1].lines, [line]);
  assert.equal("outputSinkId" in state, false);
});

test("text format is opt-in and never changes saved timestamps", () => {
  const lines = [{ time: "12:34:56", text: "Запись" }, { time: "12:35:00", text: "текста", draft: true }];
  assert.equal(restore(null, "ru-RU", "Сессия").format, "timed");
  const state = restore({ continuousText: true, sessions: [{ lines }] }, "ru-RU", "Сессия");
  assert.equal(state.format, "continuous");
  state.format = "timed";
  const reloaded = restore(JSON.parse(JSON.stringify(state)), "ru-RU", "Сессия");
  assert.equal(reloaded.format, "timed");
  assert.deepEqual(reloaded.sessions[0].lines, lines);
});

test("restore language choice and default microphone only when chosen", () => {
  const state = restore({ audioMode: "mic", lang: "uk-UA" }, "en-US", "Session");
  assert.equal(state.audioMode, "mic");
  assert.equal(state.lang, "uk-UA");
  assert.equal(state.sessions.length, 1);
  assert.equal(state.sessions[0].id, state.activeSessionId);
  assert.equal(restore(null, "ru-RU", "Session").audioMode, "tab");
});

test("partial updates never duplicate final words or replace previous sessions", () => {
  const run = { lines: [{ text: "Yesterday" }], initialLength: 1, partial: "" };
  const time = "11:22:33";
  assert.equal(applyEvents(run, [
    { type: "partial", open: [{ text: "Test" }], tail: [{ text: "one" }] },
    { type: "partial", open: [{ text: "Test" }], tail: [{ text: "two" }] },
  ], time), false);
  assert.equal(run.partial, "Test two");
  assert.equal(run.lines.length, 1);
  assert.equal(applyEvents(run, [{ type: "commit", words: [{ text: "Test" }, { text: "two" }] }], time), true);
  assert.equal(run.partial, "");
  assert.equal(run.lines.length, 2);
  applyEvents(run, [{ type: "replace", words: [{ text: "Done" }, { text: "!", join: true }] }], time);
  assert.deepEqual(run.lines, [{ text: "Yesterday" }, { text: "Done!", time }]);
});

test("worklet never loses samples on partial blocks or Stop", async () => {
  let Processor;
  const sent = [];
  const source = await readFile("public/pcm-worklet.js", "utf8");
  vm.runInNewContext(source, {
    AudioWorkletProcessor: class { port = { postMessage: data => sent.push(data) }; },
    registerProcessor(name, ctor) { Processor = ctor; },
  });
  const node = new Processor();
  let n = 0;
  for (const size of [128, 256, 256, 128, 700, 19]) {
    node.process([[Float32Array.from({ length: size }, () => n++)]]);
  }
  node.port.onmessage();
  assert.equal(sent.pop(), null);
  assert.deepEqual(sent.map(([v]) => v.length), [640, 640, 207]);
  assert.deepEqual(sent.flatMap(([v]) => Array.from(v)), Array.from({ length: n }, (_, i) => i));
  assert.equal(node.process([]), false);
});

test("extension starts only on demand and has no external code or host permissions", async () => {
  const manifest = JSON.parse(await readFile("public/manifest.json", "utf8"));
  assert.deepEqual(manifest.permissions, ["activeTab", "tabCapture"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  assert.match(manifest.content_security_policy.extension_pages, /connect-src 'self'/);
  assert.match(githubCatalog.revision, /^[a-f0-9]{40}$/);
  assert.deepEqual(bundledPack.languages.map(l => l.code), ["ru", "uk", "en"]);
  assert.equal((await stat("public/" + bundledPack.file)).size, bundledPack.bytes);
  const locales = await Promise.all(["ru", "uk", "en"].map(async lang =>
    JSON.parse(await readFile("public/_locales/" + lang + "/messages.json", "utf8"))));
  for (const locale of locales) assert.deepEqual(Object.keys(locale), Object.keys(locales[0]));
});

test("toolbar click reuses an existing panel even after worker restart", async () => {
  let click, contexts = [];
  const created = [], selected = [];
  const url = "chrome-extension://example/";
  const chrome = {
    runtime: {
      getURL: path => url + path, getContexts: async () => contexts,
      sendMessage: async message => selected.push(message.tabId),
    },
    windows: { create: async options => created.push(options.url), update: async () => {} },
    tabs: { update: async () => {} },
    action: { onClicked: { addListener: fn => { click = fn; } } },
  };
  const source = await readFile("public/background.js", "utf8");
  vm.runInNewContext(source, { chrome, console });
  assert.equal(created.length, 0);
  click({ id: 15 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(created, [url + "sidepanel.html?tabId=15"]);
  contexts = [{ documentUrl: created[0], windowId: 5, tabId: 10 }];
  vm.runInNewContext(source, { chrome, console });
  click({ id: 16 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(selected, [16]);
  assert.equal(created.length, 1);
});
