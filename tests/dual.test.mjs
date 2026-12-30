import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { Recognition } from "../public/recognition.js";
import { applyEvents, preserveDraft, restore, formatTranscript } from "../public/state.js";

test("a fresh profile uses the tab, explicit source and language choices survive reload", () => {
  assert.equal(restore(null, "ru-RU", "Session").audioMode, "tab");
  for (const audioMode of ["tab", "mic", "both"]) {
    const pref = { audioMode, lang: "uk-UA", format: "dialogue" };
    const next = restore(pref, "ru-RU", "Session");
    assert.equal(next.audioMode, audioMode);
    assert.equal(next.lang, "uk-UA");
    assert.equal(next.format, "dialogue");
  }
});

test("out-of-order, simultaneous and replaced results retain the other stream and old history", () => {
  const lines = [{ time: "12:00:00", text: "Earlier", source: "tab" }];
  const [tab, mic] = ["tab", "mic"].map(source => ({
    lines, source, initialLength: 1, startedAt: 10000, partial: "",
  }));
  const commit = (run, text, start, type = "commit") => applyEvents(run, [{ type, words: [{ text, start }] }]);
  commit(mic, "B", 1.4);
  commit(tab, "A", 0.4);
  commit(tab, "C", 2.1);
  assert.deepEqual(lines.map(l => l.text), ["Earlier", "A", "B", "C"]);
  assert.equal(lines[1].at, 10400);
  commit(tab, "A2", 1.4, "replace");
  assert.deepEqual(lines.map(l => l.text), ["Earlier", "A2", "B"]);
  assert.equal(tab.changedFrom, 1);
  applyEvents(mic, [{ type: "partial", open: [{ start: 3, text: "Draft" }], tail: [] }]);
  commit(tab, "Late", 4);
  preserveDraft(mic);
  assert.deepEqual(lines.map(l => l.text), ["Earlier", "A2", "B", "Draft", "Late"]);
  assert.equal(lines[3].source, "mic");
  assert.ok(lines[3].draft);
});

test("formats keep single-source history and group consecutive turns only in dialogue", () => {
  const t = key => ({ me: "Я", otherSpeaker: "Собеседник", draft: "Черновик" })[key];
  const rows = [
    { time: "11:12:13", text: "Начало." },
    { time: "11:12:14", source: "tab", text: "Когда" },
    { time: "11:12:17", source: "tab", text: "встреча?" },
    { time: "11:12:21", source: "mic", text: "Завтра.", draft: true },
  ];
  assert.equal(formatTranscript(rows, "continuous", t), "Начало. Когда встреча? [Черновик] Завтра.");
  assert.equal(formatTranscript(rows, "dialogue", t), "Начало.\n\nСобеседник: Когда встреча?\n\nЯ: [Черновик] Завтра.");
  assert.equal(formatTranscript(rows, "timed", t),
    "[11:12:13] Начало.\n[11:12:14] Собеседник: Когда\n[11:12:17] Собеседник: встреча?\n[11:12:21] Я: [Черновик] Завтра.");
});

test("separate worklet inputs stay sample-aligned across silence and a partial flush", async () => {
  let Processor;
  const blocks = [];
  vm.runInNewContext(await readFile("public/pcm-worklet.js", "utf8"), {
    Float32Array,
    AudioWorkletProcessor: class { port = { postMessage: pair => blocks.push(pair) }; },
    registerProcessor(name, ctor) { Processor = ctor; },
  });
  const node = new Processor({ numberOfInputs: 2 });
  const input = n => [new Float32Array(128).fill(n)];
  node.process([input(1), []]);
  for (let i = 0; i < 4; i++) node.process([input(1), input(2)]);
  node.process([[], input(3)]);
  node.port.onmessage();
  assert.equal(blocks.pop(), null);
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0][0], new Float32Array(640).fill(1));
  assert.deepEqual(blocks[0][1], new Float32Array(640).fill(2, 128));
  assert.deepEqual(blocks[1][0], new Float32Array(128));
  assert.deepEqual(blocks[1][1], new Float32Array(128).fill(3));
});

// Fake workers make races deterministic. Browser tests run real WASM separately.
function dual(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const statuses = [], ended = [];
  const oldWorker = globalThis.Worker, oldChrome = globalThis.chrome;
  globalThis.chrome = { runtime: { getURL: path => path } };
  globalThis.Worker = class {
    sent = [];
    postMessage(message) { this.sent.push(message); }
    reply(type) { this.onmessage({ data: { type } }); }
    terminate() { this.terminated = true; }
  };
  t.after(() => {
    globalThis.Worker = oldWorker;
    globalThis.chrome = oldChrome;
  });
  const rec = new Recognition({
    mode: "both", code: "ru", tabId: 1,
    onStatus: s => statuses.push(s), onEnd: s => ended.push(s),
    onEvents() {},
  });
  rec.connect = () => {
    for (const channel of rec.channels) channel.input = { disconnect() {} };
    rec.node = { port: { postMessage() {}, close() {} } };
    rec.micTrack = { enabled: true };
    rec.listening = true;
  };
  rec.start();
  const [tab, mic] = rec.channels.map(c => c.worker);
  mic.reply("ready");
  assert.ok(!rec.listening);
  tab.reply("ready");
  assert.ok(rec.listening);
  return { rec, tab, mic, statuses, ended };
}

test("mute zeros only mic samples, unmute continues on the same pair", t => {
  const { rec, tab, mic } = dual(t);
  const pair = () => [new Float32Array(640).fill(0.5), new Float32Array(640).fill(0.25)];
  rec.setMuted(true);
  assert.equal(rec.micTrack.enabled, false);
  rec.feed(pair());
  assert.ok(mic.sent.at(-1).samples.every(x => x === 0));
  assert.ok(tab.sent.at(-1).samples.every(x => x === 0.5));
  rec.setMuted(false);
  assert.equal(rec.micTrack.enabled, true);
  rec.feed(pair());
  assert.ok(mic.sent.at(-1).samples.every(x => x === 0.25));
  rec.close();
});

test("a stalled worker cannot delay termination forever or cancel the healthy final pass", t => {
  const { rec, tab, mic, ended } = dual(t);
  rec.feed([new Float32Array(640), new Float32Array(640)]);
  rec.stop("sourceEnded");
  rec.feed(null);
  assert.equal(tab.sent.at(-1).type, "finish");
  assert.equal(mic.sent.at(-1).type, "finish");
  t.mock.timers.tick(12000);
  tab.reply("consumed");
  t.mock.timers.tick(3000);
  assert.ok(mic.terminated);
  assert.ok(!tab.terminated);
  assert.deepEqual(ended, []);
  tab.reply("done");
  assert.deepEqual(ended, ["timeout"]);
  assert.ok(tab.terminated);
  mic.reply("done");
  assert.equal(ended.length, 1);
});

test("a worker crash flushes the other source and reports exactly one error", t => {
  const { rec, tab, mic, ended } = dual(t);
  mic.onerror();
  assert.ok(mic.terminated && rec.stopping);
  rec.feed([new Float32Array(128), new Float32Array(128)]);
  rec.feed(null);
  assert.deepEqual(tab.sent.map(m => m.type), ["start", "audio", "finish"]);
  assert.deepEqual(mic.sent.map(m => m.type), ["start"]);
  tab.reply("done");
  assert.deepEqual(ended, ["engineError"]);
});
