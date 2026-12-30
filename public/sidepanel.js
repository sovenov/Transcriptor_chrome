import { Recognition } from "./recognition.js";
import { availableLanguages, bundledPack, githubCatalog } from "./packs.js";
import { installedPackIds } from "./pack-store.js";
import { setupPackDialog } from "./pack-dialog.js";
import { languageName } from "./language-names.js";
import { restore, newSession, applyEvents, preserveDraft, storageKey, limitBytes, formatTranscript, lineText, speakerName } from "./state.js";

const $ = id => document.getElementById(id);
const t = key => chrome.i18n.getMessage(key);
const locale = chrome.i18n.getUILanguage();
document.documentElement.lang = locale;
$("version").textContent = chrome.runtime.getManifest().version;
for (const element of document.querySelectorAll("[data-i18n]")) {
  element.textContent = t(element.dataset.i18n);
}
for (const element of document.querySelectorAll("[data-title]")) {
  element.title = t(element.dataset.title);
  element.setAttribute("aria-label", element.title);
}

const defaultLanguage = bundledPack.languages.find(l => l.code === locale.split("-")[0])?.tag || "en-US";

async function loadState() {
  try {
    const legacy = localStorage.getItem(storageKey);
    const result = await chrome.runtime.sendMessage({ type: "history-read", legacy });
    if (!result?.ok) throw new Error("Unreadable history");
    const stored = JSON.parse(result.value);
    if (legacy !== null) {
      if (result.value !== legacy || localStorage.getItem(storageKey) !== legacy) {
        throw new Error("The previous history changed");
      }
      localStorage.removeItem(storageKey);
    }
    return stored;
  } catch {
    // Never start an empty session over an unreadable or conflicting history.
    status("historyError", "error");
    document.querySelectorAll("button, select, input").forEach(control => { control.disabled = true; });
    throw new Error("Could not load Transcriptor history");
  }
}

// Load only the installed IDs before restoring a previously selected language.
const installed = await installedPackIds(githubCatalog.packs).catch(() => new Set());
const state = restore(await loadState(), defaultLanguage, t("session"), installed);
let languages;
const selectedLanguage = () => languages.find(language => language.tag === state.lang);

function refreshLanguages() {
  const choices = availableLanguages(installed);
  const builtIn = choices.slice(0, bundledPack.languages.length);
  const extras = choices.slice(builtIn.length).map(language => ({
    ...language, name: languageName(language.code, locale),
  })).sort((a, b) => a.name.localeCompare(b.name, locale));
  languages = [...builtIn, ...extras];
  if (!selectedLanguage()) state.lang = defaultLanguage;
  $("lang").replaceChildren(...languages.map(({ name, tag }) => new Option(name, tag)));
  $("lang").value = state.lang;
}
const active = () => state.sessions.find(s => s.id === state.activeSessionId);
let tabId = Number(new URL(location.href).searchParams.get("tabId"));
let tabTitle = "";
let recording = null;
let unsaved = false;
let usedBytes = 0;
let copyTimer;

function status(key, style = "") {
  $("status").textContent = t(key);
  $("status").className = style;
}

function notice(key) {
  $("notice").hidden = !key;
  $("notice").textContent = key ? t(key) : "";
}

let saveVersion = 0;
async function save() {
  const version = ++saveVersion;
  const value = JSON.stringify(state);
  usedBytes = 2 * (storageKey.length + value.length);
  $("storageUsage").textContent = t("history") + " · " + (usedBytes / 1048576).toFixed(2) + " / 5 " + t("unit");
  syncButtons();
  const result = await chrome.runtime.sendMessage({ type: "history-write", value }).catch(() => null);
  if (version !== saveVersion) return;
  unsaved = !result?.ok;
  if (unsaved || usedBytes >= limitBytes - 8192) {
    notice("storageError");
    recording?.stop();
  } else if ($("notice").textContent === t("storageError")) {
    notice();
  }
  syncButtons();
}

function syncButtons() {
  const busy = !!recording;
  $("start").hidden = busy;
  $("start").disabled = unsaved || usedBytes >= limitBytes - 8192;
  $("stop").hidden = !busy;
  $("stop").disabled = !!recording?.stopping;
  $("packs").disabled = busy;
  for (const control of [$("audioMode"), $("lang"), $("newSession"), $("deleteSession"), ...$("sessionTabs").children]) {
    control.disabled = busy;
  }
  const empty = !active().lines.length;
  $("copy").disabled = $("exportTxt").disabled = empty;
  $("clear").disabled = busy || empty;
  $("empty").hidden = !empty || !!$("partial").textContent;
  $("empty").textContent = t(busy ? "waiting" : "empty");
}

function drawSessions() {
  $("sessionTabs").replaceChildren();
  $("sessionSummary").textContent = active().name;
  for (const session of state.sessions) {
    const button = document.createElement("button");
    button.textContent = session.name;
    button.setAttribute("aria-pressed", session === active());
    button.onclick = () => selectSession(session);
    $("sessionTabs").append(button);
    if (session === active()) button.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function visibleFormat() {
  return state.format === "dialogue" && $("dialogueOption").hidden ? "timed" : state.format;
}

// A mixed session keeps its dialogue view even if the next source is different.
function updateFormat() {
  $("dialogueOption").hidden = state.audioMode !== "both" && !active().lines.some(line => line.source);
  const format = visibleFormat();
  $(format).checked = true;
  const output = $("output");
  const range = output.scrollHeight - output.clientHeight;
  const position = range - output.scrollTop < 48 ? 1 : output.scrollTop / range;
  output.classList.toggle("continuous", format === "continuous");
  output.classList.toggle("dialogue", format === "dialogue");
  output.scrollTop = position * (output.scrollHeight - output.clientHeight);
}

$("format").onchange = event => {
  state.format = event.target.id;
  updateFormat();
  save();
};

function makeLine(text, source, timestamp) {
  const div = document.createElement("div");
  if (timestamp) {
    const time = document.createElement("span");
    time.className = "ts";
    time.textContent = timestamp;
    div.append(time);
  }
  if (source) {
    div.dataset.source = source;
    const name = document.createElement("span");
    name.className = "speaker";
    name.textContent = speakerName(source, t);
    div.append(name);
  }
  div.append(document.createTextNode(text));
  return div;
}

// Rebuild only the tail affected by a late result. Keep separate provisional
// text for each engine, including while the other engine is finishing.
function drawLines(from = 0, runs = []) {
  const output = $("output");
  const follow = output.scrollHeight - output.scrollTop - output.clientHeight < 48;
  const lines = $("lines");
  if (!from) lines.replaceChildren();
  while (lines.children.length > from) {
    lines.lastElementChild.remove();
    lines.lastChild?.remove(); // space between adjacent fragments
  }
  for (const line of active().lines.slice(from)) {
    const div = makeLine(lineText(line, t), line.source, line.time);
    div.className = "line";
    if (lines.lastChild) lines.append(" ");
    lines.append(div);
  }
  const partial = $("partial");
  partial.replaceChildren();
  const open = runs.filter(run => run.partial).sort((a, b) => a.partialStart - b.partialStart);
  for (const run of open) {
    if (partial.lastChild) partial.append(" ");
    partial.append(makeLine(run.partial, run.source));
  }
  syncButtons();
  if (follow || !runs.length) output.scrollTop = output.scrollHeight;
}

function selectSession(session) {
  state.activeSessionId = session.id;
  drawSessions();
  updateFormat();
  drawLines();
  save();
}

function updateMic() {
  const muted = !!recording?.muted;
  const button = $("muteMic");
  button.hidden = recording?.mode !== "both" || !recording.listening || !!recording.stopping;
  button.setAttribute("aria-pressed", String(muted));
  button.title = t(muted ? "unmuteHint" : "muteHint");
  button.setAttribute("aria-label", button.title);
}

$("muteMic").onclick = () => {
  recording?.setMuted(!recording.muted);
  updateMic();
};

function updateSource() {
  const both = state.audioMode === "both";
  const mic = state.audioMode === "mic";
  $("sourceDescription").textContent = mic ? t("micHint") : tabTitle || t(tabId ? "currentTab" : "tabHint");
  $("sourceDescription").title = $("sourceDescription").textContent;
  const language = selectedLanguage().name;
  $("lang").title = language;
  $("sourceSummary").textContent = t(both ? "bothShort" : state.audioMode) + " · " + language;
  $("sourceSummary").title = $("sourceSummary").textContent;
  updateFormat();
}

async function selectTab(id) {
  if (recording) {
    if (tabId !== id && !unsaved) notice("busyTab");
    return;
  }
  tabId = id;
  tabTitle = "";
  history.replaceState(null, "", "?tabId=" + id);
  if (!unsaved && !$("start").disabled) notice();
  updateSource();
  if (!id) return;
  const tab = await chrome.tabs.get(id).catch(() => null);
  if (tabId === id) {
    tabTitle = tab?.title || "";
    updateSource();
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id === chrome.runtime.id && message.type === "select-tab") {
    selectTab(message.tabId);
    if (!recording) status("ready");
    respond(true);
  }
});

function start() {
  if (recording || $("start").disabled) return;
  notice();
  const lines = active().lines;
  const both = state.audioMode === "both";
  const sources = both ? ["tab", "mic"] : [state.audioMode];
  const runs = sources.map(source => ({
    lines, initialLength: lines.length, partial: "", source: both ? source : undefined,
  }));
  recording = new Recognition({
    mode: state.audioMode, tabId, code: selectedLanguage().code, packId: selectedLanguage().packId,
    onStatus(key) {
      status(key, key.startsWith("listening") ? "active" : "");
      updateMic();
      syncButtons();
    },
    onEvents(events, source) {
      const run = runs[sources.indexOf(source)];
      run.startedAt = recording.startedAt;
      const previous = run.partial;
      const changed = applyEvents(run, events, new Date().toTimeString().slice(0, 8));
      if (!changed && previous === run.partial) return;
      drawLines(changed ? run.changedFrom : lines.length, runs);
      if (changed) save();
    },
    onEnd(key) {
      recording = null;
      let from = lines.length;
      if (["timeout", "engineError", "audioError"].includes(key)) {
        for (const run of runs) {
          if (preserveDraft(run, new Date().toTimeString().slice(0, 8))) {
            from = Math.min(from, run.changedFrom);
          }
        }
      }
      if (from < lines.length) {
        drawLines(from);
        save();
      } else {
        $("partial").replaceChildren();
      }
      if (key) status(key, ["stopped", "sourceEnded"].includes(key) ? "" : "error");
      updateMic();
      syncButtons();
    },
  });
  recording.start();
}

$("start").onclick = start;
$("stop").onclick = () => recording?.stop();
window.addEventListener("pagehide", () => recording?.close());

$("audioMode").onchange = () => {
  state.audioMode = $("audioMode").value;
  updateSource();
  status("ready");
  save();
};
$("lang").onchange = () => {
  state.lang = $("lang").value;
  updateSource();
  status("ready");
  save();
};
$("newSession").onclick = () => {
  let n = state.sessions.length + 1;
  while (state.sessions.some(s => s.name === t("session") + " " + n)) n++;
  const session = newSession(t("session") + " " + n);
  state.sessions.push(session);
  selectSession(session);
};
$("deleteSession").onclick = () => {
  if (active().lines.length && !confirm(t("confirmDelete"))) return;
  state.sessions.splice(state.sessions.indexOf(active()), 1);
  if (!state.sessions.length) state.sessions.push(newSession(t("session") + " 1"));
  selectSession(state.sessions[0]);
};
$("clear").onclick = () => {
  if (!confirm(t("confirmClear"))) return;
  active().lines = [];
  updateFormat();
  drawLines();
  save();
};

function transcript() {
  return formatTranscript(active().lines, visibleFormat(), t);
}

$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(transcript());
    $("copy").textContent = t("copied");
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { $("copy").textContent = t("copy"); }, 1600);
  } catch {
    notice("copyError");
  }
};
$("exportTxt").onclick = () => {
  const url = URL.createObjectURL(new Blob([transcript()], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  const name = active().name.replace(/[^\p{L}\p{N}_-]+/gu, "_");
  link.download = name + "-" + new Date().toISOString().slice(0, 19).replace(/:/g, "-") + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

setupPackDialog(installed, () => {
  refreshLanguages();
  updateSource();
  save();
});

for (const group of ["controls", "sessions"]) {
  const field = group + "Visible";
  $(group).open = state[field];
  $(group).ontoggle = () => {
    state[field] = $(group).open;
    save();
  };
}
refreshLanguages();
$("audioMode").value = state.audioMode;

drawSessions();
drawLines();
save();
selectTab(tabId);
status("ready");
