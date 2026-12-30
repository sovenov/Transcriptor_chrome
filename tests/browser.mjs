// Optional end-to-end test. All audio is a local fixture. Never use a real
// profile or microphone. See README for the environment variables.
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");
const ext = path.resolve(process.env.EXT_DIR || "dist");
const fixtures = path.resolve(process.env.LAB_DIR);
const artifacts = await mkdtemp(path.join(tmpdir(), "transcriptor-test-"));
const microphone = path.join(fixtures, "microphone.wav");
await readFile(microphone);
const isWindows = process.platform === "win32";
const id = createHash("sha256").update(ext, isWindows ? "utf16le" : "utf8")
  .digest("hex").slice(0, 32).replace(/./g, digit => String.fromCharCode(97 + parseInt(digit, 16)));
const origin = "chrome-extension://" + id;
const ctx = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROME_PATH,
  headless: true, chromiumSandbox: true, offline: true, acceptDownloads: true,
  viewport: { width: 420, height: 682 }, locale: process.env.TEST_LOCALE || "ru-RU",
  ignoreDefaultArgs: ["--disable-extensions", "--mute-audio"],
  args: [
    "--disable-extensions-except=" + ext, "--load-extension=" + ext,
    "--allowlisted-extension-id=" + id, "--disable-background-networking", "--disable-component-update",
    "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + microphone,
    "--lang=" + (process.env.TEST_LOCALE || "ru"),
  ],
});
let page;
try {
  ctx.setDefaultTimeout(8000);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker");
  console.log("Browser", ctx.browser()?.version(), sw.url(), artifacts);
  assert.equal(sw.url(), origin + "/service-worker.js");
  const requests = [], errors = [];
  ctx.on("request", request => {
    if (request.url().startsWith(origin) || /^https?:/.test(request.url())) requests.push(request.url());
  });
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(e.message));
    p.on("console", msg => { if (msg.type() === "error") console.error(msg.text()); });
  });
  const tab = await ctx.newPage();
  await tab.goto("data:text/html,<title>Local test</title><audio controls></audio>");
  await tab.bringToFront();
  const tabId = await sw.evaluate(async () => (await chrome.tabs.query({ active: true }))[0].id);
  assert.ok(await sw.evaluate(() => chrome.action.onClicked.hasListeners()));
  // An MV3 worker may still be registering its static modules when observed.
  const startup = new Set([origin + "/toolbar.js", origin + "/history.js"]);
  assert.deepEqual(requests.filter(url => !startup.has(url)), []);
  // Do not play the speech fixtures through the operator's speakers.
  await ctx.addInitScript(() => {
    if (location.protocol !== "chrome-extension:") return;
    window.tracks = [];
    const getMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async options => {
      const stream = await getMedia(options);
      window.tracks.push(...stream.getAudioTracks());
      return stream;
    };
    window.AudioContext = class extends AudioContext {
      constructor(options) { super({ ...options, sinkId: { type: "none" } }); }
    };
  });
  const savedKey = "trans_criptirator_state_v2";
  await ctx.addInitScript(key => {
    if (location.protocol !== "chrome-extension:" || sessionStorage.getItem("fixture")) return;
    sessionStorage.setItem("fixture", "1");
    localStorage.setItem(key, JSON.stringify({
      lang: "ru-RU", audioMode: "virtual-mic", outputSinkId: "legacy", activeSessionId: "test",
      sessions: [{ id: "test", name: "Сессия 1", lines: [
        { text: "Сегодня мы разберём, как меняется скорость поезда", time: "10:11:12" },
        { text: "на разных участках пути. Сначала построим график,", time: "10:11:17" },
        { text: "а затем найдём среднюю скорость за всё время поездки.", time: "10:11:22" },
      ] }],
    }));
  }, savedKey);
  const panel = ctx.waitForEvent("page", p => p.url().startsWith(origin));
  await sw.evaluate(async tabId => chrome.windows.create({
    url: chrome.runtime.getURL("sidepanel.html?tabId=" + tabId),
    type: "popup", width: 446, height: 740, focused: true,
  }), tabId);
  page = await panel;
  await page.waitForSelector("#status:not(:empty)");
  await ctx.setOffline(true);
  async function noWorkers() {
    for (let n = 0; n < 100 && page.workers().length; n++) await delay(20);
    assert.equal(page.workers().length, 0);
  }
  const $ = id => page.locator("#" + id);
  const snapshot = name => page.screenshot({ path: path.join(artifacts, name + ".png") });
  const snapshotText = await page.locator("body").ariaSnapshot();
  assert.match(snapshotText, /Transcriptor 2\.2/);
  const contexts = await sw.evaluate(async () => chrome.runtime.getContexts({ contextTypes: ["TAB"] }));
  assert.ok(contexts.some(c => c.documentUrl === page.url()));
  console.log("Offline", await page.evaluate(() => !navigator.onLine));
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.locator("#lang option").count(), 3);
  assert.equal(await $("audioMode").inputValue(), "tab");
  assert.equal(await $("audioMode option").count(), 3);
  await snapshot("ready");
  await $("audioMode").selectOption("both");
  await $("lang").selectOption("uk-UA");
  await page.reload();
  await page.waitForSelector("#status:not(:empty)");
  assert.equal(await $("audioMode").inputValue(), "both");
  assert.equal(await $("lang").inputValue(), "uk-UA");
  assert.ok(await $("muteMic").isHidden());
  assert.equal(await page.evaluate(() => window.tracks.length), 0);
  await noWorkers();
  await $("audioMode").selectOption("tab");
  await $("lang").selectOption("ru-RU");
  await $("packs").click();
  assert.equal(await page.locator("#catalog .pack").count(), 37);
  await snapshot("packs");
  await $("closeDialog").click();
  await noWorkers();
  assert.ok(!requests.some(url => /tinyasr|worklet|asr-worker/.test(url)));
  assert.ok(await sw.evaluate(async () => (await chrome.tabCapture.getCapturedTabs()).every(t => t.status === "stopped")));
  console.log("Idle and pack catalog: no capture, worker or model");
  assert.equal(await page.evaluate(key => localStorage.getItem(key), savedKey), null);
  await page.reload();
  await page.waitForSelector("#status:not(:empty)");
  assert.ok(await $("timed").isChecked());
  assert.equal(await page.locator(".ts:visible").count(), 3);
  assert.equal(await $("audioMode").inputValue(), "tab");
  const timed = "[10:11:12] Сегодня мы разберём, как меняется скорость поезда\n" +
    "[10:11:17] на разных участках пути. Сначала построим график,\n" +
    "[10:11:22] а затем найдём среднюю скорость за всё время поездки.";
  const plain = timed.replace(/\[\d\d:\d\d:\d\d\] /g, "").replaceAll("\n", " ");
  const choose = mode => page.locator("label:has(#" + mode + ")").click();
  async function checkOutput(expected) {
    // Observe the Copy button without overwriting the system clipboard.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async text => { window.copiedText = text; };
    });
    await $("copy").click();
    await page.waitForFunction(() => window.copiedText !== undefined);
    assert.equal(await page.evaluate(() => window.copiedText), expected);
    await page.evaluate(() => { delete window.copiedText; });
    const download = page.waitForEvent("download");
    await $("exportTxt").click();
    assert.equal(await readFile(await (await download).path(), "utf8"), expected);
  }
  await snapshot("timed");
  await checkOutput(timed);
  await choose("continuous");
  assert.equal(await $("output").innerText(), plain);
  assert.equal(await page.locator(".ts:visible").count(), 0);
  assert.equal(await $("lines").evaluate(el => {
    const selection = getSelection();
    selection.selectAllChildren(el);
    const text = selection.toString();
    selection.removeAllRanges();
    return text;
  }), plain);
  await page.reload();
  await page.waitForSelector("#status:not(:empty)");
  assert.ok(await $("continuous").isChecked());
  assert.equal(await $("lines").innerText(), plain);
  await snapshot("continuous");
  await checkOutput(plain);
  await $("continuous").press("ArrowLeft");
  assert.ok(await $("timed").isChecked());
  assert.equal(await page.locator(".ts:visible").count(), 3);
  await checkOutput(timed);
  await noWorkers();
  console.log("Text formats, manual selection, copy, TXT and restore OK");
  await $("newSession").click();
  await $("start").click();
  await $("stop").click();
  await $("start").waitFor({ state: "visible" });
  await page.waitForFunction(() => document.querySelector("#start").disabled === false);
  await noWorkers();
  console.log("Migration and startup cancellation OK");

  async function start(workerCount = 1) {
    await $("start").click();
    await page.waitForFunction(() => document.querySelector("#status").className !== "");
    assert.equal(await $("status").getAttribute("class"), "active", await $("status").textContent());
    assert.ok(await $("lang").isDisabled());
    assert.ok(await $("audioMode").isDisabled());
    assert.equal(page.workers().length, workerCount);
    assert.equal(await $("muteMic").isVisible(), workerCount === 2);
  }
  async function stopped() {
    await $("start").waitFor({ state: "visible", timeout: 17000 });
    assert.ok(await $("muteMic").isHidden());
    assert.notEqual(await $("status").getAttribute("class"), "error", await $("status").textContent());
    await page.waitForFunction(() => document.querySelector("#partial").textContent === "");
    await noWorkers();
    assert.equal(await $("lang").isDisabled(), false);
  }

  for (const [lang, tag, keyword] of [
    ["ru", "ru-RU", /речи|сегодня|распознавание/i],
    ["en", "en-US", /speech|browser|internet/i],
    ["uk", "uk-UA", /веселка|райдуга|атмосфері|сонця/i],
  ]) {
    if (process.env.MIC_ONLY) break;
    const audio = (await readFile(path.join(fixtures, lang + ".wav"))).toString("base64");
    await tab.evaluate(data => {
      document.querySelector("audio").src = "data:audio/wav;base64," + data;
    }, audio);
    await $("lang").selectOption(tag);
    await start();
    const active = await sw.evaluate(() => chrome.tabCapture.getCapturedTabs());
    assert.ok(active.some(entry => entry.tabId === tabId && entry.status === "active"));
    await tab.evaluate(() => document.querySelector("audio").play());
    await page.waitForFunction(() => !!document.querySelector("#partial").textContent);
    if (lang === "ru") {
      const worker = page.workers()[0];
      await choose("continuous");
      assert.equal(page.workers()[0], worker);
      assert.ok(await $("stop").isVisible());
      await snapshot("live");
    }
    await tab.waitForFunction(() => document.querySelector("audio").ended, null, { timeout: 32000 });
    await $("stop").click();
    await stopped();
    const words = await $("lines").innerText();
    console.log(lang, words);
    assert.match(words, keyword);
    await snapshot(lang);
    if (lang === "ru") {
      assert.doesNotMatch(words, /\d\d:\d\d:\d\d|[\r\n]/);
      await checkOutput(words);
      await choose("timed");
      assert.ok(await page.locator(".ts:visible").count() > 0);
    }
    const download = page.waitForEvent("download");
    await $("exportTxt").click();
    const txt = await readFile(await (await download).path(), "utf8");
    assert.match(txt, keyword);
    await $("newSession").click();
  }

  await $("lang").selectOption("ru-RU");
  await $("audioMode").selectOption("mic");
  await ctx.grantPermissions([]);
  await $("start").click();
  await page.waitForSelector("#status.error");
  await noWorkers();
  assert.ok(await $("start").isEnabled());
  await $("audioMode").selectOption("both");
  await $("start").click();
  await page.waitForSelector("#status.error");
  await noWorkers();
  assert.ok(await page.evaluate(async () => (await chrome.tabCapture.getCapturedTabs())
    .every(t => t.status !== "active")));
  assert.equal(await page.evaluate(() => window.tracks.filter(t => t.readyState === "live").length), 0);
  console.log("Denied mic permission in mic and dual modes: clean recovery");
  await $("audioMode").selectOption("mic");
  await ctx.grantPermissions(["microphone"]);

  await start();
  assert.ok(await sw.evaluate(async () => (await chrome.tabCapture.getCapturedTabs()).every(t => t.status === "stopped")));
  await page.waitForFunction(() => !!document.querySelector("#partial").textContent, null, { timeout: 10000 });
  await page.waitForFunction(() => /интернет/.test(document.querySelector("#output").textContent), null, { timeout: 16000 });
  await $("stop").click();
  await stopped();
  assert.match(await $("lines").innerText(), /проверяем|речи|распознавание/i);
  console.log("Microphone", await $("lines").innerText());
  await snapshot("mic");
  await page.reload();
  await page.waitForSelector(".line");
  assert.equal(await $("audioMode").inputValue(), "mic");
  assert.equal(await page.locator("#sessionTabs button").count(), process.env.MIC_ONLY ? 2 : 5);
  await noWorkers();
  await $("audioMode").selectOption("tab");
  if (process.env.LONG_WAV) {
    // Use unbroken speech. Count lines while the speaker is still talking,
    // since a single correct transcript delivered only at Stop is a regression.
    await $("newSession").click();
    const bytes = await readFile(path.resolve(fixtures, process.env.LONG_WAV));
    await tab.evaluate(data => {
      document.querySelector("audio").src = "data:audio/wav;base64," + data;
    }, bytes.toString("base64"));
    await start();
    const duration = await tab.evaluate(async () => {
      const audio = document.querySelector("audio");
      await audio.play();
      return audio.duration;
    });
    assert.ok(duration >= 35 && isFinite(duration), "Expected at least 35 s of speech");
    const lines = page.locator("#lines .line");
    let count = 0, last = 0, longest = 0;
    const begin = Date.now();
    while (true) {
      const { time, ended } = await tab.evaluate(() => {
        const audio = document.querySelector("audio");
        return { time: audio.currentTime, ended: audio.ended };
      });
      assert.ok(Date.now() - begin < duration * 1000 + 20000, "Playback stalled");
      assert.ok(await $("stop").isVisible(), await $("status").textContent());
      longest = Math.max(longest, time - last);
      const current = await lines.count();
      if (current > count) {
        count = current;
        last = time;
      }
      if (ended) break;
      await delay(250);
    }
    const stop = Date.now();
    await $("stop").click();
    await stopped();
    console.log("Monologue", { duration, count, longestGapSec: longest, stopMs: Date.now() - stop });
    assert.ok(count >= Math.floor(duration / 10), "Too few lines saved during speech");
    assert.ok(longest < 15, "No line was saved for 15 s of speech");
    assert.ok(await lines.count() >= count);
    await snapshot("monologue");
  }
  if (process.env.DUAL_WAV) {
    await $("newSession").click();
    await $("audioMode").selectOption("both");
    assert.equal(await page.locator("#levels, meter").count(), 0);
    assert.ok(await $("muteMic").isHidden());
    assert.ok(await $("dialogueOption").isVisible());
    await choose("dialogue");
    await noWorkers();
    await snapshot("dual-ready");
    const audio = await readFile(path.resolve(fixtures, process.env.DUAL_WAV));
    await tab.evaluate(data => {
      document.querySelector("audio").src = "data:audio/wav;base64," + data;
    }, audio.toString("base64"));
    await start(2);
    const workers = page.workers();
    // Silent test devices may deliver fewer than 16,000 samples per wall-clock
    // second. Measure the same PCM timeline that TinyASR uses for word offsets.
    await page.evaluate(() => {
      const epoch = Date.now();
      const channels = new Map();
      const post = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (data, ...args) {
        if (data.type === "audio") {
          if (!channels.has(this)) channels.set(this, { samples: 0, audible: 0 });
          const channel = channels.get(this);
          channel.samples += data.samples.length;
          if (data.samples.some(value => value !== 0)) channel.audible++;
        }
        return post.call(this, data, ...args);
      };
      window.readClock = () => {
        const [tab, mic] = channels.values();
        return { wall: Date.now(), audio: epoch + tab.samples / 16, tab, mic };
      };
    });
    assert.ok(await page.evaluate(() => window.tracks.length === 2 &&
      window.tracks.every(track => track.readyState === "live")));
    const duration = await tab.evaluate(async () => {
      const audio = document.querySelector("audio");
      await audio.play();
      return audio.duration;
    });
    assert.ok(duration >= 28 && Number.isFinite(duration));
    const waitUntil = time => tab.waitForFunction(t => document.querySelector("audio").currentTime >= t,
      time, { timeout: 20000 });
    assert.ok(await page.locator("header #muteMic").isVisible());
    assert.ok(await $("muteMic").getAttribute("aria-label"));
    await page.waitForFunction(() => document.querySelector("#output [data-source=tab]") &&
      document.querySelector("#output [data-source=mic]"));
    await snapshot("dual-live");
    // The mute control must remain accessible even with both sections closed.
    await page.locator("#controls summary").click();
    await page.locator("#sessions summary").click();
    const sizes = await page.evaluate(() => {
      const height = selector => Math.round(document.querySelector(selector).getBoundingClientRect().height);
      return { controls: height("#controls"), sessions: height("#sessions"), format: height("#format"),
        buttons: ["#copy", "#exportTxt", "#clear"].map(height) };
    });
    console.log("Compact layout", sizes);
    assert.ok(sizes.controls <= 33 && sizes.sessions <= 33 && sizes.format <= 28);
    assert.ok(sizes.buttons.every(h => h >= 24 && h <= 28));
    await waitUntil(9);
    await $("muteMic").click();
    const before = await page.evaluate(() => window.readClock());
    const muteStart = before.audio;
    assert.equal(await $("muteMic").getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => window.tracks.filter(t => !t.enabled).length), 1);
    assert.ok(await $("muteMic").locator(".micOff").isVisible());
    await snapshot("dual-muted");
    await waitUntil(17);
    const after = await page.evaluate(() => window.readClock());
    const muteEnd = after.audio;
    assert.ok(after.mic.samples > before.mic.samples);
    assert.equal(after.mic.samples, after.tab.samples);
    assert.equal(after.mic.audible, before.mic.audible, "Speech reached the muted mic worker");
    assert.ok(after.tab.audible > before.tab.audible, "Tab went silent during mic mute");
    await $("muteMic").click();
    assert.equal(await $("muteMic").getAttribute("aria-pressed"), "false");
    assert.ok(await $("muteMic").locator(".micOn").isVisible());
    assert.ok(await page.evaluate(() => window.tracks.every(t => t.enabled)));
    assert.equal(page.workers().length, 2);
    assert.ok(workers.every(worker => page.workers().includes(worker)));
    await choose("timed");
    await waitUntil(22);
    await snapshot("dual-timed");
    await choose("dialogue");
    await tab.waitForFunction(() => document.querySelector("audio").ended, null,
      { timeout: duration * 1000 + 10000 });
    const stop = Date.now();
    await $("stop").click();
    await stopped();
    const stopMs = Date.now() - stop;
    assert.ok(await page.evaluate(() => window.tracks.every(t => t.readyState === "ended")));
    const savedLines = () => page.evaluate(async () => {
      const result = await chrome.runtime.sendMessage({ type: "history-read" });
      const state = JSON.parse(result.value);
      return state.sessions.find(s => s.id === state.activeSessionId).lines;
    });
    const rows = await savedLines();
    assert.equal(await page.locator("#lines .line").count(), rows.length);
    const remote = rows.filter(r => r.source === "tab"), local = rows.filter(r => r.source === "mic");
    assert.ok(rows.every((r, i) => r.at > 0 && !r.draft && (!i || r.at >= rows[i - 1].at)));
    assert.match(remote.map(r => r.text).join(" "), /поезд|станци/i);
    assert.match(local.map(r => r.text).join(" "), /интернет|распознавание/i);
    assert.ok(local.some(r => r.at < muteStart) && local.some(r => r.at >= muteEnd));
    assert.ok(!local.some(r => r.at > muteStart + 1000 && r.at < muteEnd - 1000));
    assert.ok(remote.some(r => r.at >= muteEnd), "Missing tab transcript after mute");
    console.log("Dual offline", { duration, stopMs, tab: remote.length, mic: local.length,
      muteMs: after.wall - before.wall, mutedAudioMs: muteEnd - muteStart, first: rows[0].time, last: rows.at(-1).time });
    await snapshot("dual-dialogue");
    const names = await page.evaluate(() => ({
      mic: chrome.i18n.getMessage("me"), tab: chrome.i18n.getMessage("otherSpeaker"),
    }));
    const turns = [];
    for (const [i, row] of rows.entries()) {
      if (rows[i - 1]?.source === row.source) turns[turns.length - 1] += " " + row.text;
      else turns.push(names[row.source] + ": " + row.text);
    }
    await checkOutput(turns.join("\n\n"));
    assert.equal(await page.locator("#lines .speaker:visible").count(), turns.length);
    await choose("continuous");
    const plain = rows.map(r => r.text).join(" ");
    assert.equal(await $("lines").innerText(), plain);
    await checkOutput(plain);
    await choose("timed");
    await checkOutput(rows.map(r => "[" + r.time + "] " + names[r.source] + ": " + r.text).join("\n"));
    await choose("dialogue");
    await page.reload();
    await page.waitForSelector("#status:not(:empty)");
    assert.equal(await $("audioMode").inputValue(), "both");
    assert.ok(await $("dialogue").isChecked());
    assert.deepEqual(await savedLines(), rows);
    await noWorkers();
    await page.locator("#controls summary").click();
    await $("audioMode").selectOption("tab");
    assert.ok(await $("dialogueOption").isVisible());
    assert.ok(await $("muteMic").isHidden());
    await $("audioMode").selectOption("both");
  }
  let expectedRequests = [];
  if (process.env.PACK_WAV) {
    const { testPackFlow } = await import("./pack-flow.mjs");
    const audio = await readFile(path.resolve(fixtures, process.env.PACK_WAV));
    expectedRequests = await testPackFlow({ ctx, page, tab, audio, start, stopped, snapshot, requests });
    if (!process.env.DUAL_WAV) await $("audioMode").selectOption("tab");
  }
  // Closing the tab must also stop the microphone in dual mode.
  await start(process.env.DUAL_WAV ? 2 : 1);
  await tab.close();
  await stopped();
  assert.ok(await page.evaluate(() => window.tracks.every(track => track.readyState === "ended")));
  console.log("Source tab closed: clean stop");
  assert.deepEqual(errors, []);
  assert.deepEqual(requests.filter(url => /^https?:/.test(url)), expectedRequests);
  console.log("Offline transcription passed. Unexpected HTTP requests: 0");
} catch (e) {
  if (page && !page.isClosed()) {
    console.log(await page.locator("body").innerText(), page.workers().length);
    await page.screenshot({ path: path.join(artifacts, "error.png") });
  }
  throw e;
} finally {
  await ctx.close();
}
