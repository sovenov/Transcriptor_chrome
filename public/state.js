import { findLanguage } from "./packs.js";

export const storageKey = "trans_criptirator_state_v2";
export const limitBytes = 5 * 1024 * 1024;

export function newSession(name) {
  return { id: crypto.randomUUID(), name, createdAt: Date.now(), lines: [] };
}

// Reuse the v1 storage key and lines. Unknown audio modes revert to the tab,
// never to a microphone that the user did not explicitly choose.
export function restore(saved, defaultLanguage, sessionLabel, installed) {
  const sessions = (Array.isArray(saved?.sessions) ? saved.sessions : [])
    .filter(s => s && typeof s === "object")
    .map((s, i) => ({
      ...s,
      id: s.id || crypto.randomUUID(),
      name: s.name || sessionLabel + " " + (i + 1),
      lines: Array.isArray(s.lines) ? s.lines : [],
    }));
  if (!sessions.length) sessions.push(newSession(sessionLabel + " 1"));
  return {
    layoutVersion: 2,
    sessions,
    activeSessionId: sessions.find(s => s.id === saved?.activeSessionId)?.id || sessions[0].id,
    lang: findLanguage(saved?.lang, installed)?.tag || defaultLanguage,
    audioMode: ["both", "mic"].includes(saved?.audioMode) ? saved.audioMode : "tab",
    format: ["timed", "continuous", "dialogue"].includes(saved?.format)
      ? saved.format : saved?.continuousText === true ? "continuous" : "timed",
    sessionsVisible: saved?.sessionsVisible !== false,
    controlsVisible: saved?.controlsVisible !== false,
  };
}

function wordsText(words) {
  let text = "";
  for (const word of words) {
    if (text && !word.join) text += " ";
    text += word.text;
  }
  return text.trim();
}

// Each worker has its own partial and may replace only its own commits.
// Both insert into the same session, ordered by speech onset, not worker latency.
function insertLine(run, text, offset, fallback, draft = false) {
  const line = { time: fallback, text };
  if (draft) line.draft = true;
  let index = run.lines.length;
  if (run.source) {
    line.source = run.source;
    line.at = Number.isFinite(offset) ? run.startedAt + Math.round(offset * 1000) : Date.now();
    line.time = new Date(line.at).toTimeString().slice(0, 8);
    while (index > run.initialLength) {
      const previous = run.lines[index - 1];
      if (previous.at < line.at || (previous.at === line.at &&
          (previous.source === "tab" || line.source === "mic"))) break;
      index--;
    }
  }
  run.lines.splice(index, 0, line);
  run.changedFrom = Math.min(run.changedFrom, index);
}

export function applyEvents(run, events, timestamp) {
  run.changedFrom = Infinity;
  for (const event of events) {
    if (event.type === "partial") {
      const words = [...event.open, ...event.tail];
      run.partial = wordsText(words);
      run.partialStart = words[0]?.start;
    } else if (event.type === "commit" || event.type === "replace") {
      if (event.type === "replace") {
        for (let i = run.lines.length - 1; i >= run.initialLength; i--) {
          if (run.lines[i].source === run.source) {
            run.lines.splice(i, 1);
            run.changedFrom = i;
          }
        }
      }
      const text = wordsText(event.words);
      if (text) insertLine(run, text, event.words[0].start, timestamp);
      run.partial = "";
      run.partialStart = undefined;
    }
  }
  return Number.isFinite(run.changedFrom);
}

export function preserveDraft(run, timestamp) {
  const text = run.partial.trim();
  if (!text) return false;
  run.changedFrom = Infinity;
  insertLine(run, text, run.partialStart, timestamp, true);
  run.partial = "";
  return true;
}

export function speakerName(source, t) {
  return source === "tab" ? t("otherSpeaker") : source === "mic" ? t("me") : "";
}

export function lineText(line, t) {
  return line.draft ? "[" + t("draft") + "] " + line.text : line.text;
}

export function formatTranscript(lines, format, t) {
  if (format === "continuous") return lines.map(line => lineText(line, t)).join(" ").replace(/\s+/gu, " ").trim();
  const rows = [];
  for (const [i, line] of lines.entries()) {
    const speaker = speakerName(line.source, t);
    const text = lineText(line, t);
    if (format === "dialogue" && speaker && lines[i - 1]?.source === line.source) {
      rows[rows.length - 1] += " " + text;
    } else {
      const time = format === "timed" ? "[" + line.time + "] " : "";
      rows.push(time + (speaker ? speaker + ": " : "") + text);
    }
  }
  return rows.join(format === "dialogue" ? "\n\n" : "\n");
}
