import "./toolbar.js";
import { historyOperation } from "./history.js";

// Serialize across panel reloads. A queued write can finish after the window
// closes and a subsequent read must observe that write.
let historyQueue = Promise.resolve();
chrome.runtime.onMessage.addListener((request, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 ||
      sender.url?.split("?")[0] !== chrome.runtime.getURL("sidepanel.html")) return;
  if (request?.type !== "history-read" && request?.type !== "history-write") return;
  historyQueue = historyQueue.then(() => historyOperation(request)).then(
    value => reply({ ok: true, value }),
    () => reply({ ok: false }),
  ).catch(() => {}); // A closed reply channel must not poison the next operation.
  return true;
});
