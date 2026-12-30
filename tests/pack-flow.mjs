// Optional integration test for the actual extension UI, IndexedDB and worker.
// Only a deliberate LIVE_GITHUB=1 run accesses GitHub. Otherwise Playwright
// serves the exact checked-in model to the pinned Transcriptor request, offline.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { githubCatalog } from "../public/packs.js";

export async function testPackFlow({ ctx, page, tab, audio, start, stopped, snapshot, requests }) {
  const $ = id => page.locator("#" + id);
  const { repository, revision, directory } = githubCatalog;
  const model = "fr-de.tzf.gz";
  const url = `https://raw.githubusercontent.com/${repository}/${revision}/${directory}/${model}`;
  const network = () => requests.filter(address => /^https?:/.test(address));
  assert.deepEqual(network(), []);
  if (!await $("newSession").isVisible()) await page.locator("#sessions summary").click();
  await $("newSession").click();
  await $("audioMode").selectOption("tab");
  await $("packs").click();
  await $("packSearch").fill("Deutsch");
  assert.equal(await page.locator("#catalog .pack:visible").count(), 1);
  const download = page.locator("#catalog [data-pack=fr-de] button");
  const installed = page.locator("#installed [data-pack=fr-de] button");
  const headers = { "access-control-allow-origin": "*" };

  // Cancel a pending request, then reject a short response without committing it.
  let release;
  const pause = new Promise(resolve => { release = resolve; });
  await ctx.route(url, async route => {
    await pause;
    await route.abort().catch(() => {});
  }, { times: 1 });
  const pending = page.waitForRequest(url);
  await download.click();
  await pending;
  await $("cancelPack").click();
  release();
  await $("packTransfer").waitFor({ state: "hidden" });
  assert.equal(await installed.count(), 0);
  await ctx.route(url, route => route.fulfill({ body: "short", headers }), { times: 1 });
  await download.click();
  await page.waitForSelector("#packMessage.error");
  assert.equal(await installed.count(), 0);
  assert.equal(await page.locator("#lang option").count(), 3);

  // A missing model must surface an error after exactly one request. The
  // user can retry the same file and no other repository may be contacted.
  await ctx.route(url, route => route.fulfill({ status: 404, body: "missing", headers }), { times: 1 });
  await download.click();
  await page.waitForFunction(() => {
    const message = document.querySelector("#packMessage");
    return !message.hidden && message.textContent === chrome.i18n.getMessage("packNetwork");
  });
  assert.deepEqual(network(), [url, url, url]);
  assert.equal(await installed.count(), 0);
  assert.ok(await download.isEnabled());

  const live = process.env.LIVE_GITHUB === "1";
  if (live) await ctx.setOffline(false);
  else await ctx.route(url, route => route.fulfill({ path: "language-packs/" + model, headers }), { times: 1 });
  try {
    await download.click();
    await page.waitForSelector("#packMessage:not([hidden])", { timeout: live ? 120000 : 20000 });
    assert.ok(await installed.isVisible(), await $("packMessage").innerText());
    await snapshot("pack-installed");
  } finally {
    await ctx.setOffline(true);
  }
  // Guard the offline phase even when Chromium replaces the extension
  // renderer on reload. Also verify that it never even tries a remote request.
  await ctx.route(/^https?:\/\//, route => route.abort("internetdisconnected"));
  const expected = [url, url, url, url];
  assert.deepEqual(network(), expected);
  await $("closeDialog").click();
  assert.equal(await page.locator("#lang option").count(), 5);
  await $("lang").selectOption("fr");
  await page.reload();
  await page.waitForSelector("#status:not(:empty)");
  const session = await ctx.newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
  });
  await page.waitForFunction(() => !navigator.onLine);
  assert.equal(await $("lang").inputValue(), "fr");
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(page.workers().length, 0);
  await tab.evaluate(data => {
    document.querySelector("audio").src = "data:audio/wav;base64," + data;
  }, audio.toString("base64"));
  await $("audioMode").selectOption("both");
  await start(2);
  assert.ok(await $("packs").isDisabled());
  await $("muteMic").click();
  await tab.evaluate(() => document.querySelector("audio").play());
  await tab.waitForFunction(() => document.querySelector("audio").ended, null, { timeout: 30000 });
  await $("stop").click();
  await stopped();
  const words = await $("lines").innerText();
  console.log("Offline French", words);
  assert.match(words, /ciel|phénomène|soleil|pluie/i);
  await snapshot("offline-french");

  await $("packs").click();
  page.once("dialog", prompt => prompt.accept());
  await installed.click();
  await download.waitFor();
  await $("closeDialog").click();
  await page.reload();
  await page.waitForSelector("#status:not(:empty)");
  assert.equal(await page.locator("#lang option").count(), 3);
  assert.notEqual(await $("lang").inputValue(), "fr");
  assert.equal(await $("lines").innerText(), words);
  assert.deepEqual(network(), expected);
  console.log("Cancel, invalid file, 404 with no fallback, install, offline reload, dual workers, uninstall and history OK");
  return expected;
}
