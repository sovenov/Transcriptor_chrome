import { test } from "node:test";
import assert from "node:assert/strict";
import { Recognition } from "../public/recognition.js";
import { applyEvents, preserveDraft, restore } from "../public/state.js";

// A controlled worklet/worker pair lets us test a stall and a slow queue
// independently, without burning CPU or relying on wall clock timings.
function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const statuses = [], ended = [], sent = [];
  const oldWorker = globalThis.Worker, oldChrome = globalThis.chrome;
  globalThis.chrome = { runtime: { getURL: path => path } };
  globalThis.Worker = class {
    postMessage(message) { sent.push(message.type); }
    terminate() { this.terminated = true; }
  };
  t.after(() => {
    globalThis.Worker = oldWorker;
    globalThis.chrome = oldChrome;
  });
  const rec = new Recognition({
    mode: "tab", tabId: 1, code: "ru",
    onStatus: value => statuses.push(value), onEnd: value => ended.push(value),
    onEvents: () => {},
  });
  rec.connect = () => {
    rec.node = { port: { postMessage() {}, close() {} } };
    rec.channels[0].input = { disconnect() {} };
    rec.listening = true;
  };
  rec.start();
  const worker = rec.channels[0].worker;
  const reply = type => worker.onmessage({ data: { type } });
  reply("ready");
  return { rec, worker, reply, statuses, ended, sent };
}

test("Stop drains a progressing queue even when total processing exceeds 15 seconds", t => {
  const { rec, reply, ended, sent } = setup(t);
  rec.feed([new Float32Array(640)]);
  rec.stop();
  rec.feed([new Float32Array(128)]);
  rec.feed(null);
  for (let i = 0; i < 2; i++) {
    t.mock.timers.tick(11000);
    reply("consumed");
  }
  assert.equal(rec.channels[0].pending, 0);
  assert.deepEqual(ended, []);
  assert.deepEqual(sent, ["start", "audio", "audio", "finish"]);
  reply("done");
  t.mock.timers.tick(30000);
  assert.deepEqual(ended, ["stopped"]);
});

test("unresponsive worklet cannot prevent finalization or send a second finish", t => {
  const { rec, reply, sent, ended } = setup(t);
  rec.feed([new Float32Array(640)]);
  rec.stop("sourceEnded");
  t.mock.timers.tick(800);
  rec.feed(null);
  rec.feed([new Float32Array(20)]);
  assert.deepEqual(sent, ["start", "audio", "finish"]);
  reply("done");
  assert.deepEqual(ended, ["sourceEnded"]);
});

test("worker that truly stalls is released once, after the last progress", t => {
  const { rec, worker, reply, ended } = setup(t);
  rec.feed([new Float32Array(640)]);
  rec.stop();
  rec.feed(null);
  t.mock.timers.tick(12000);
  reply("consumed");
  t.mock.timers.tick(14999);
  assert.deepEqual(ended, []);
  t.mock.timers.tick(1);
  assert.equal(worker.terminated, true);
  reply("done");
  assert.deepEqual(ended, ["timeout"]);
});

test("lag indication recovers without stopping or losing audio", t => {
  const { rec, statuses, reply, ended } = setup(t);
  for (let i = 0; i < 60; i++) rec.feed([new Float32Array(640)]);
  for (let i = 0; i < 60; i++) reply("consumed");
  assert.deepEqual(statuses, ["loading", "catchingUp", "listeningTab"]);
  assert.deepEqual(ended, []);
  rec.close();
});

test("overload limits the backlog and drains the accepted audio before reporting it", t => {
  const { rec, statuses, sent, reply, ended } = setup(t);
  for (let i = 0; i < 275; i++) rec.feed([new Float32Array(640)]);
  assert.equal(rec.channels[0].pending, 250);
  assert.equal(sent.filter(item => item === "audio").length, 250);
  assert.deepEqual(statuses, ["loading", "catchingUp", "finishing"]);
  rec.feed(null);
  assert.equal(sent.at(-1), "finish");
  for (let i = 0; i < 250; i++) reply("consumed");
  assert.equal(rec.channels[0].pending, 0);
  assert.equal(statuses.at(-1), "finishing");
  reply("done");
  assert.deepEqual(ended, ["overload"]);
});

test("recovery keeps just the latest unconfirmed words and identifies them after reload", () => {
  const run = { lines: [], partial: "", initialLength: 0 };
  const time = "12:13:14";
  applyEvents(run, [
    { type: "partial", open: [{ text: "Первое" }], tail: [] },
    { type: "commit", words: [{ text: "Первое." }] },
    { type: "partial", open: [{ text: "Второе" }], tail: [{ text: "слово" }] },
  ], time);
  assert.ok(preserveDraft(run, time));
  assert.equal(preserveDraft(run, time), false);
  const state = restore({ sessions: [{ lines: run.lines }] }, "ru-RU", "Сессия");
  assert.deepEqual(state.sessions[0].lines, [
    { time, text: "Первое." }, { time, text: "Второе слово", draft: true },
  ]);
});
