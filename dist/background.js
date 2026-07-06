// src/background.js
var panelWindowId = null;
var panelTabId = null;
chrome.action.onClicked.addListener((tab) => {
  openExtensionPanel(tab).catch((err) => {
    console.warn("open panel failed:", err);
  });
});
chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === panelWindowId) {
    panelWindowId = null;
    panelTabId = null;
  }
});
async function openExtensionPanel(tab) {
  const tabId = Number.isInteger(tab?.id) ? tab.id : null;
  const tabTitle = typeof tab?.title === "string" ? tab.title.trim() : "";
  const params = new URLSearchParams();
  if (tabId !== null) params.set("tabId", String(tabId));
  if (tabTitle) params.set("tabTitle", tabTitle);
  const query = params.size ? `?${params.toString()}` : "";
  const url = chrome.runtime.getURL(`sidepanel.html${query}`);
  if (panelWindowId !== null) {
    try {
      await chrome.windows.get(panelWindowId);
      if (panelTabId !== null) await chrome.tabs.update(panelTabId, { url });
      await chrome.windows.update(panelWindowId, { focused: true });
      return;
    } catch {
      panelWindowId = null;
      panelTabId = null;
    }
  }
  try {
    const win = await chrome.windows.create({
      url,
      type: "popup",
      width: 420,
      height: 760,
      focused: true
    });
    panelWindowId = win?.id ?? null;
    panelTabId = win?.tabs?.[0]?.id ?? null;
  } catch {
    await chrome.tabs.create({ url });
  }
}
