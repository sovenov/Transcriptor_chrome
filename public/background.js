// Only a toolbar click opens the panel. No page scripts, audio or models run here.
const panelURL = chrome.runtime.getURL("sidepanel.html");
let opening = Promise.resolve();

chrome.action.onClicked.addListener((tab) => {
  opening = opening.then(() => openPanel(tab.id)).catch(console.error);
});

async function openPanel(tabId) {
  // The MV3 service worker can restart while the panel is still open.
  const contexts = await chrome.runtime.getContexts({ contextTypes: ["TAB"] });
  const panel = contexts.find(c => c.documentUrl?.split("?")[0] === panelURL);
  if (panel) {
    await chrome.windows.update(panel.windowId, { focused: true });
    await chrome.tabs.update(panel.tabId, { active: true });
    await chrome.runtime.sendMessage({ type: "select-tab", tabId }).catch(() => {});
    return;
  }

  const url = panelURL + "?tabId=" + tabId;
  await chrome.windows.create({ url, type: "popup", width: 446, height: 740, focused: true });
}
