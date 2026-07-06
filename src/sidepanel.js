const $ = (id) => document.getElementById(id);
const els = {
  status: $("status"),
  sessionsTitle: $("sessionsTitle"),
  inputTitle: $("inputTitle"),
  langLabel: $("langLabel"),
  audioModeLabel: $("audioModeLabel"),
  sourceLabel: $("sourceLabel"),
  sourceDescription: $("sourceDescription"),
  sourceHint: $("sourceHint"),
  lang: $("lang"),
  audioMode: $("audioMode"),
  outputDeviceField: $("outputDeviceField"),
  outputDeviceLabel: $("outputDeviceLabel"),
  outputDevice: $("outputDevice"),
  outputActions: $("outputActions"),
  applyOutputDevice: $("applyOutputDevice"),
  refreshDevices: $("refreshDevices"),
  start: $("start"),
  stop: $("stop"),
  output: $("output"),
  partial: $("partial"),
  copy: $("copy"),
  exportTxt: $("exportTxt"),
  clear: $("clear"),
  storageUsage: $("storageUsage"),
  grantAccess: $("grantAccess"),
  toggleSessions: $("toggleSessions"),
  sessionsBody: $("sessionsBody"),
  sessionTabs: $("sessionTabs"),
  newSession: $("newSession"),
  deleteSession: $("deleteSession"),
  toggleControls: $("toggleControls"),
  controlsBody: $("controlsBody"),
};

const SpeechRecognitionCtor =
  globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const AudioContextCtor = globalThis.AudioContext || globalThis.webkitAudioContext;
const TARGET_TAB_ID = getTargetTabIdFromUrl();
const TARGET_TAB_TITLE = getTargetTabTitleFromUrl();

const STORAGE_KEY = "trans_criptirator_state_v2";
const LAYOUT_VERSION = 2;
const RECOGNITION_IDLE_RESTART_MS = 6000;
const SILENT_RESTART_DELAY_MS = 100;
const LOCAL_STORAGE_CAP_MB = 5;
const BYTES_IN_MB = 1024 * 1024;
const STORAGE_STOP_MB = 4.99;
const STORAGE_STOP_BYTES = STORAGE_STOP_MB * BYTES_IN_MB;
const STORAGE_OVERFLOW_ALERT_TEXT = "Память Transcriptor переполнена!";

const PRIORITY_LANGUAGE_OPTIONS = [
  { value: "en-US", short: "EN", name: "English" },
  { value: "ru-RU", short: "RU", name: "Russian" },
];

const EXTRA_LANGUAGE_OPTIONS = [
  { value: "af-ZA", short: "AF", name: "Afrikaans" },
  { value: "am-ET", short: "AM", name: "Amharic" },
  { value: "ar-EG", short: "AR", name: "Arabic" },
  { value: "as-IN", short: "AS", name: "Assamese" },
  { value: "az-AZ", short: "AZ", name: "Azerbaijani" },
  { value: "be-BY", short: "BE", name: "Belarusian" },
  { value: "bg-BG", short: "BG", name: "Bulgarian" },
  { value: "bn-BD", short: "BN", name: "Bengali" },
  { value: "bs-BA", short: "BS", name: "Bosnian" },
  { value: "ca-ES", short: "CA", name: "Catalan" },
  { value: "ceb-PH", short: "CEB", name: "Cebuano" },
  { value: "ckb-IQ", short: "CKB", name: "Central Kurdish" },
  { value: "cs-CZ", short: "CS", name: "Czech" },
  { value: "cy-GB", short: "CY", name: "Welsh" },
  { value: "da-DK", short: "DA", name: "Danish" },
  { value: "de-DE", short: "DE", name: "German" },
  { value: "el-GR", short: "EL", name: "Greek" },
  { value: "es-ES", short: "ES", name: "Spanish" },
  { value: "et-EE", short: "ET", name: "Estonian" },
  { value: "eu-ES", short: "EU", name: "Basque" },
  { value: "fa-IR", short: "FA", name: "Persian" },
  { value: "ff-SN", short: "FF", name: "Fulah" },
  { value: "fil-PH", short: "FIL", name: "Filipino" },
  { value: "fi-FI", short: "FI", name: "Finnish" },
  { value: "fr-FR", short: "FR", name: "French" },
  { value: "ga-IE", short: "GA", name: "Irish" },
  { value: "gl-ES", short: "GL", name: "Galician" },
  { value: "gu-IN", short: "GU", name: "Gujarati" },
  { value: "ha-NG", short: "HA", name: "Hausa" },
  { value: "he-IL", short: "HE", name: "Hebrew" },
  { value: "hi-IN", short: "HI", name: "Hindi" },
  { value: "hr-HR", short: "HR", name: "Croatian" },
  { value: "hu-HU", short: "HU", name: "Hungarian" },
  { value: "hy-AM", short: "HY", name: "Armenian" },
  { value: "id-ID", short: "ID", name: "Indonesian" },
  { value: "ig-NG", short: "IG", name: "Igbo" },
  { value: "is-IS", short: "IS", name: "Icelandic" },
  { value: "it-IT", short: "IT", name: "Italian" },
  { value: "ja-JP", short: "JA", name: "Japanese" },
  { value: "jv-ID", short: "JV", name: "Javanese" },
  { value: "ka-GE", short: "KA", name: "Georgian" },
  { value: "kam-KE", short: "KAM", name: "Kamba" },
  { value: "kk-KZ", short: "KK", name: "Kazakh" },
  { value: "km-KH", short: "KM", name: "Khmer" },
  { value: "kn-IN", short: "KN", name: "Kannada" },
  { value: "ko-KR", short: "KO", name: "Korean" },
  { value: "ky-KG", short: "KY", name: "Kyrgyz" },
  { value: "lb-LU", short: "LB", name: "Luxembourgish" },
  { value: "lg-UG", short: "LG", name: "Ganda" },
  { value: "ln-CD", short: "LN", name: "Lingala" },
  { value: "lo-LA", short: "LO", name: "Lao" },
  { value: "lt-LT", short: "LT", name: "Lithuanian" },
  { value: "luo-KE", short: "LUO", name: "Luo" },
  { value: "lv-LV", short: "LV", name: "Latvian" },
  { value: "mi-NZ", short: "MI", name: "Maori" },
  { value: "mk-MK", short: "MK", name: "Macedonian" },
  { value: "ml-IN", short: "ML", name: "Malayalam" },
  { value: "mn-MN", short: "MN", name: "Mongolian" },
  { value: "mr-IN", short: "MR", name: "Marathi" },
  { value: "ms-MY", short: "MS", name: "Malay" },
  { value: "my-MM", short: "MY", name: "Burmese" },
  { value: "nb-NO", short: "NB", name: "Norwegian Bokmal" },
  { value: "ne-NP", short: "NE", name: "Nepali" },
  { value: "nl-NL", short: "NL", name: "Dutch" },
  { value: "ny-MW", short: "NY", name: "Nyanja" },
  { value: "om-ET", short: "OM", name: "Oromo" },
  { value: "or-IN", short: "OR", name: "Odia" },
  { value: "pa-Guru-IN", short: "PA", name: "Punjabi" },
  { value: "pl-PL", short: "PL", name: "Polish" },
  { value: "ps-AF", short: "PS", name: "Pashto" },
  { value: "pt-BR", short: "PT", name: "Portuguese" },
  { value: "ro-RO", short: "RO", name: "Romanian" },
  { value: "sd-IN", short: "SD", name: "Sindhi" },
  { value: "si-LK", short: "SI", name: "Sinhala" },
  { value: "sk-SK", short: "SK", name: "Slovak" },
  { value: "sl-SI", short: "SL", name: "Slovenian" },
  { value: "sn-ZW", short: "SN", name: "Shona" },
  { value: "so-SO", short: "SO", name: "Somali" },
  { value: "sq-AL", short: "SQ", name: "Albanian" },
  { value: "sr-RS", short: "SR", name: "Serbian" },
  { value: "su-ID", short: "SU", name: "Sundanese" },
  { value: "sv-SE", short: "SV", name: "Swedish" },
  { value: "sw-KE", short: "SW", name: "Swahili" },
  { value: "ta-IN", short: "TA", name: "Tamil" },
  { value: "te-IN", short: "TE", name: "Telugu" },
  { value: "tg-TJ", short: "TG", name: "Tajik" },
  { value: "th-TH", short: "TH", name: "Thai" },
  { value: "tr-TR", short: "TR", name: "Turkish" },
  { value: "uk-UA", short: "UK", name: "Ukrainian" },
  { value: "umb-AO", short: "UMB", name: "Umbundu" },
  { value: "ur-PK", short: "UR", name: "Urdu" },
  { value: "uz-UZ", short: "UZ", name: "Uzbek" },
  { value: "vi-VN", short: "VI", name: "Vietnamese" },
  { value: "wo-SN", short: "WO", name: "Wolof" },
  { value: "xh-ZA", short: "XH", name: "Xhosa" },
  { value: "yo-NG", short: "YO", name: "Yoruba" },
  { value: "cmn-Hans-CN", short: "ZH", name: "Chinese" },
  { value: "zu-ZA", short: "ZU", name: "Zulu" },
].sort((a, b) => a.short.localeCompare(b.short) || a.name.localeCompare(b.name));

const LANGUAGE_OPTIONS = [...PRIORITY_LANGUAGE_OPTIONS, ...EXTRA_LANGUAGE_OPTIONS];
const SUPPORTED_LANGUAGE_VALUES = new Set(LANGUAGE_OPTIONS.map((lang) => lang.value));
const AUDIO_MODE_TAB = "tab";
const AUDIO_MODE_VIRTUAL_MIC = "virtual-mic";
const SUPPORTED_AUDIO_MODES = new Set([AUDIO_MODE_TAB, AUDIO_MODE_VIRTUAL_MIC]);

const UI_TEXT = {
  ru: {
    ready: "Готово",
    start: "Старт",
    stop: "Стоп",
    sessions: "Сессии",
    input: "Источник",
    show: "Показать",
    hide: "Скрыть",
    newSession: "Новая сессия",
    deleteSession: "Удалить сессию",
    language: "Язык распознавания",
    audioMode: "Источник распознавания",
    tabAudioMode: "Звук с вкладки",
    virtualMicAudioMode: "Звук с виртуального микрофона",
    source: "Источник аудио",
    tabAudioSource: "Текущая вкладка браузера",
    sourceHint: "Сначала откройте сайт, затем запустите расширение",
    virtualMicHint:
      "Выберите виртуальный динамик, например CABLE Input. Web Speech будет слушать соответствующий виртуальный микрофон.",
    outputDevice: "Выходное устройство вкладки",
    applyToCurrentTab: "Применить к вкладке",
    refreshDevices: "Обновить устройства",
    allowMicrophoneAccess: "Разрешить доступ к микрофону",
    sessionBase: "Сессия",
    copy: "Копировать",
    exportTxt: "Экспорт .txt",
    clear: "Очистить",
    listeningToMic: "Слушаю звук вкладки...",
    listeningToVirtualMic: "Слушаю виртуальный микрофон...",
    speechDetected: "Речь обнаружена...",
    micAccessBlocked:
      "Не удалось получить звук вкладки. Откройте нужную вкладку через кнопку расширения и попробуйте снова.",
    micAccessBlockedVirtual:
      "Доступ к микрофону заблокирован. Нажмите 'Разрешить доступ к микрофону' и разрешите его на открытой вкладке.",
    stopped: "Остановлено",
    webSpeechUnavailable: "Web Speech API недоступен в этом браузере.",
    startingRecognition: "Захватываю звук вкладки...",
    startingRecognitionVirtual: "Запускаю распознавание через виртуальный микрофон...",
    cannotApplyOutputDevice: "Не удалось применить выходное устройство: {error}",
    cannotRefreshOutputDevices: "Не удалось обновить устройства: {error}",
    switchingLanguage: "Переключаю язык распознавания на {lang}...",
    speechPermissionDenied:
      "Доступ к захвату или распознаванию звука запрещен.",
    speechPermissionDeniedVirtual:
      "Доступ к распознаванию речи запрещен. Нажмите 'Разрешить доступ к микрофону' и разрешите его на открытой вкладке.",
    cannotStartRecognition: "Не удалось запустить распознавание речи: {error}",
    reconnectingMic: "Переподключаю звук вкладки...",
    reconnectingVirtualMic: "Переподключаю виртуальный микрофон...",
    reconnectFailed: "Переподключение не удалось: {error}",
    noMicrophoneDetected: "Звук вкладки недоступен.",
    noVirtualMicrophoneDetected: "Микрофон не найден.",
    speechServiceNetworkError: "Сетевая ошибка сервиса распознавания.",
    tabAudioPermissionDenied: "Доступ к звуку вкладки запрещен.",
    microphonePermissionDenied: "Доступ к микрофону запрещен.",
    speechServiceBlocked: "Сервис распознавания речи заблокирован.",
    noSpeechDetected: "Речь не обнаружена.",
    recognitionAborted: "Распознавание прервано.",
    speechRecognitionError: "Ошибка распознавания речи: {code}",
    copiedSession: "Сессия скопирована в буфер обмена.",
    storageUsage: "занято памяти {used}/{total}mb",
    initializationFailed: "Ошибка инициализации: {error}",
    tabCaptureUnavailable: "Захват аудио вкладки недоступен в этом браузере.",
    noTargetTab: "Не найдена вкладка-источник. Откройте расширение кнопкой на нужной вкладке.",
    noTabAudioTrack: "Не удалось получить аудиотрек вкладки.",
    failedReadOutputDevices: "Не удалось получить список выходных устройств.",
    outputDevicesLimitedByPermission:
      "Список выходов ограничен: {error}. Разрешите микрофон для вкладки и обновите список.",
    outputDevicesLimitedNoPermission:
      "Список выходов ограничен. Разрешите микрофон для вкладки и нажмите Обновить устройства.",
    speakerSelectionBlocked:
      "Сайт блокирует speaker-selection. На этой вкладке нельзя принудительно переключить динамик.",
    selectedDevice: "выбранное устройство",
    defaultDevice: "устройство по умолчанию",
    defaultOutputDevice: "Устройство вывода по умолчанию",
    outputPrefix: "Выход",
    outputSwitched: "Вывод переключен на {label}{details}.",
    outputDeviceNotApplied: "Выходное устройство не применено на этой вкладке.{error}",
    noPlayableMedia:
      "Не найдено воспроизводимых аудио/видео элементов. Запустите медиа на вкладке и нажмите Применить снова.",
    failedApplyOutputDevice: "Не удалось применить выходное устройство.",
    appliedAndFailedDetails: " ({applied} применено, {failed} с ошибкой)",
    appliedElementsDetails: " ({applied} элементов)",
    failedOpenPermissionPage: "Не удалось открыть страницу разрешений.",
    permissionPageOpened: "Страница разрешений открыта. Разрешите микрофон и вернитесь.",
    cannotOpenPermissionPage: "Не удалось открыть страницу разрешений: {error}",
  },
  en: {
    ready: "Ready",
    start: "Start",
    stop: "Stop",
    sessions: "Sessions",
    input: "Source",
    show: "Show",
    hide: "Hide",
    newSession: "New session",
    deleteSession: "Delete session",
    language: "Recognition language",
    audioMode: "Recognition source",
    tabAudioMode: "Tab audio",
    virtualMicAudioMode: "Virtual microphone audio",
    source: "Audio source",
    tabAudioSource: "Current browser tab",
    sourceHint: "Open the site first, then launch the extension",
    virtualMicHint:
      "Select a virtual speaker, for example CABLE Input. Web Speech will listen to the matching virtual microphone.",
    outputDevice: "Tab output device",
    applyToCurrentTab: "Apply to tab",
    refreshDevices: "Refresh devices",
    allowMicrophoneAccess: "Allow microphone access",
    sessionBase: "Session",
    copy: "Copy",
    exportTxt: "Export .txt",
    clear: "Clear",
    listeningToMic: "Listening to tab audio...",
    listeningToVirtualMic: "Listening to virtual microphone...",
    speechDetected: "Speech detected...",
    micAccessBlocked:
      "Cannot capture tab audio. Open the source tab through the extension button and try again.",
    micAccessBlockedVirtual:
      "Microphone access is blocked. Click 'Allow microphone access' and allow it in the opened tab.",
    stopped: "Stopped",
    webSpeechUnavailable: "Web Speech API is not available in this browser.",
    startingRecognition: "Capturing tab audio...",
    startingRecognitionVirtual: "Starting recognition through virtual microphone...",
    cannotApplyOutputDevice: "Cannot apply output device: {error}",
    cannotRefreshOutputDevices: "Cannot refresh output devices: {error}",
    switchingLanguage: "Switching language to {lang}...",
    speechPermissionDenied:
      "Tab audio capture or speech recognition permission was denied.",
    speechPermissionDeniedVirtual:
      "Speech recognition permission denied. Click 'Allow microphone access' and allow it in the opened tab.",
    cannotStartRecognition: "Cannot start speech recognition: {error}",
    reconnectingMic: "Reconnecting tab audio...",
    reconnectingVirtualMic: "Reconnecting virtual microphone...",
    reconnectFailed: "Reconnect failed: {error}",
    noMicrophoneDetected: "Tab audio is unavailable.",
    noVirtualMicrophoneDetected: "No microphone detected.",
    speechServiceNetworkError: "Speech service network error.",
    tabAudioPermissionDenied: "Tab audio permission denied.",
    microphonePermissionDenied: "Microphone permission denied.",
    speechServiceBlocked: "Speech recognition service is blocked.",
    noSpeechDetected: "No speech detected.",
    recognitionAborted: "Recognition aborted.",
    speechRecognitionError: "Speech recognition error: {code}",
    copiedSession: "Session was copied to clipboard.",
    storageUsage: "storage used {used}/{total}mb",
    initializationFailed: "Initialization failed: {error}",
    tabCaptureUnavailable: "Tab audio capture is not available in this browser.",
    noTargetTab: "No source tab found. Open the extension from the tab you want to transcribe.",
    noTabAudioTrack: "Could not get an audio track from the tab.",
    failedReadOutputDevices: "Failed to read output devices.",
    outputDevicesLimitedByPermission:
      "Output list is limited: {error}. Allow microphone for this tab and refresh devices.",
    outputDevicesLimitedNoPermission:
      "Output list is limited. Allow microphone for this tab and click Refresh devices.",
    speakerSelectionBlocked:
      "This site blocks speaker-selection, so forcing output device on this tab is not possible.",
    selectedDevice: "selected device",
    defaultDevice: "default device",
    defaultOutputDevice: "Default output device",
    outputPrefix: "Output",
    outputSwitched: "Output switched to {label}{details}.",
    outputDeviceNotApplied: "Output device was not applied on this tab.{error}",
    noPlayableMedia:
      "No playable audio/video elements found. Start media on the tab, then click Apply again.",
    failedApplyOutputDevice: "Failed to apply output device.",
    appliedAndFailedDetails: " ({applied} applied, {failed} failed)",
    appliedElementsDetails: " ({applied} elements)",
    failedOpenPermissionPage: "Failed to open permission page.",
    permissionPageOpened: "Permission page opened. Allow microphone there, then return.",
    cannotOpenPermissionPage: "Cannot open permission page: {error}",
  },
};

let recognition = null;
let wantListening = false;
let listening = false;
let starting = false;
let recognitionIdleTimer = null;
let lastRecognitionTextAt = 0;
let silentRestartPending = false;
let showingStorageOverflowAlert = false;
let showGrantButton = false;
let outputDevices = [];
let applyingTabSink = false;
let capturedTabStream = null;
let capturedTabAudioTrack = null;
let tabAudioContext = null;
let tabAudioSource = null;

let interimText = "";

let state = loadState();
ensureStateShape();

function formatMessage(template, params = {}) {
  if (typeof template !== "string") return String(template ?? "");
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? ""));
}

function t(key, params) {
  const lang = state?.uiLang === "en" ? "en" : "ru";
  const template = UI_TEXT[lang]?.[key] ?? UI_TEXT.en?.[key] ?? key;
  return formatMessage(template, params);
}

function getUiLanguageForRecognitionLang(lang) {
  return lang === "ru-RU" ? "ru" : "en";
}

function getDefaultRecognitionLanguage() {
  const browserLanguages = Array.isArray(navigator.languages)
    ? navigator.languages
    : [navigator.language];
  return browserLanguages.some((lang) => String(lang || "").toLowerCase().startsWith("ru"))
    ? "ru-RU"
    : "en-US";
}

function isSupportedRecognitionLanguage(lang) {
  return typeof lang === "string" && SUPPORTED_LANGUAGE_VALUES.has(lang);
}

function getLanguageOption(lang) {
  return LANGUAGE_OPTIONS.find((option) => option.value === lang) || LANGUAGE_OPTIONS[0];
}

function isVirtualMicMode() {
  return state.audioMode === AUDIO_MODE_VIRTUAL_MIC;
}

function getSourceDisplayName() {
  return TARGET_TAB_TITLE || t("tabAudioSource");
}

function renderLanguageOptions() {
  const selected = isSupportedRecognitionLanguage(state.lang) ? state.lang : "en-US";
  els.lang.innerHTML = "";
  for (const language of LANGUAGE_OPTIONS) {
    const opt = document.createElement("option");
    opt.value = language.value;
    opt.textContent = `${language.short} - ${language.name}`;
    els.lang.append(opt);
  }
  els.lang.value = selected;
}

function applyInterfaceLanguage() {
  document.documentElement.lang = state.uiLang === "en" ? "en" : "ru";

  els.start.textContent = t("start");
  els.stop.textContent = t("stop");
  els.sessionsTitle.textContent = t("sessions");
  els.inputTitle.textContent = t("input");
  els.newSession.textContent = t("newSession");
  els.deleteSession.textContent = t("deleteSession");
  els.langLabel.textContent = t("language");
  els.audioModeLabel.textContent = t("audioMode");
  const tabModeOpt = els.audioMode.querySelector(`option[value="${AUDIO_MODE_TAB}"]`);
  const virtualModeOpt = els.audioMode.querySelector(
    `option[value="${AUDIO_MODE_VIRTUAL_MIC}"]`
  );
  if (tabModeOpt) tabModeOpt.textContent = t("tabAudioMode");
  if (virtualModeOpt) virtualModeOpt.textContent = t("virtualMicAudioMode");
  els.outputDeviceLabel.textContent = t("outputDevice");
  els.applyOutputDevice.textContent = t("applyToCurrentTab");
  els.refreshDevices.textContent = t("refreshDevices");
  els.grantAccess.textContent = t("allowMicrophoneAccess");
  els.sourceLabel.textContent = t("source");
  els.sourceDescription.textContent = getSourceDisplayName();
  els.sourceDescription.title = getSourceDisplayName();
  els.sourceHint.textContent = isVirtualMicMode() ? t("virtualMicHint") : t("sourceHint");
  els.copy.textContent = t("copy");
  els.exportTxt.textContent = t("exportTxt");
  els.clear.textContent = t("clear");
  els.audioMode.value = state.audioMode;
  els.outputDeviceField.hidden = !isVirtualMicMode();
  els.outputActions.hidden = !isVirtualMicMode();

  updateSessionsVisibility();
  updateControlsVisibility();
  renderOutputDevices();
  updateStorageUsage();
}

els.start.addEventListener("click", () => {
  startListening();
});
els.stop.addEventListener("click", () => {
  stopListening();
});
els.clear.addEventListener("click", () => {
  const session = getActiveSession();
  if (!session) return;
  session.lines = [];
  interimText = "";
  persistState();
  renderTranscript();
});
els.copy.addEventListener("click", () => {
  navigator.clipboard.writeText(asText());
  setStatus("active", t("copiedSession"));
});
els.exportTxt.addEventListener("click", () => {
  const blob = new Blob([asText()], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${getActiveSessionName()}-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});
els.lang.addEventListener("change", () => {
  setLanguage(els.lang.value);
});
els.audioMode.addEventListener("change", () => {
  setAudioMode(els.audioMode.value);
});
els.outputDevice.addEventListener("change", () => {
  state.outputSinkId = els.outputDevice.value;
  const selectedOption = els.outputDevice.selectedOptions[0];
  state.outputSinkLabel = state.outputSinkId ? selectedOption?.textContent || "" : "";
  persistState();
  applyOutputDeviceToCurrentTab().catch((err) => {
    setStatus("error", t("cannotApplyOutputDevice", { error: err?.message || String(err) }));
  });
});
els.applyOutputDevice.addEventListener("click", () => {
  applyOutputDeviceToCurrentTab().catch((err) => {
    setStatus("error", t("cannotApplyOutputDevice", { error: err?.message || String(err) }));
  });
});
els.refreshDevices.addEventListener("click", () => {
  refreshOutputDevices({ requestPermission: true }).catch((err) => {
    setStatus("error", t("cannotRefreshOutputDevices", { error: err?.message || String(err) }));
  });
});
els.grantAccess.addEventListener("click", () => {
  openPermissionPage();
});
els.newSession.addEventListener("click", () => {
  createSession();
});
els.deleteSession.addEventListener("click", () => {
  deleteActiveSession();
});
els.toggleSessions.addEventListener("click", () => {
  state.sessionsVisible = !state.sessionsVisible;
  persistState();
  updateSessionsVisibility();
});
els.toggleControls.addEventListener("click", () => {
  state.controlsVisible = !state.controlsVisible;
  persistState();
  updateControlsVisibility();
});
navigator.mediaDevices?.addEventListener?.("devicechange", () => {
  if (!isVirtualMicMode()) return;
  refreshOutputDevices({ requestPermission: false }).catch(() => {});
});
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function ensureStateShape() {
  const hadLayoutVersion = typeof state.layoutVersion === "number";
  if (!hadLayoutVersion) {
    state.sessionsVisible = true;
    state.controlsVisible = true;
    state.layoutVersion = LAYOUT_VERSION;
  } else if (state.layoutVersion < LAYOUT_VERSION) {
    state.layoutVersion = LAYOUT_VERSION;
  }

  state.sessions = Array.isArray(state.sessions) ? state.sessions : [];
  state.lang = isSupportedRecognitionLanguage(state.lang)
    ? state.lang
    : getDefaultRecognitionLanguage();
  state.uiLang = getUiLanguageForRecognitionLang(state.lang);
  state.audioMode = SUPPORTED_AUDIO_MODES.has(state.audioMode)
    ? state.audioMode
    : AUDIO_MODE_TAB;
  state.outputSinkId = typeof state.outputSinkId === "string" ? state.outputSinkId : "";
  state.outputSinkLabel =
    typeof state.outputSinkLabel === "string" ? state.outputSinkLabel : "";
  delete state.settingsVisible;
  delete state.llmEndpoint;
  delete state.llmModel;
  delete state.llmPrompt;
  delete state.llmVisible;
  delete state.llmSettingsVisible;
  delete state.llmResponseVisible;
  delete state.altHotkeysEnabled;
  state.sessionsVisible =
    typeof state.sessionsVisible === "boolean" ? state.sessionsVisible : true;
  state.controlsVisible =
    typeof state.controlsVisible === "boolean" ? state.controlsVisible : true;

  if (!state.sessions.length) {
    state.sessions.push(makeSession(`${t("sessionBase")} 1`));
  } else {
    for (const s of state.sessions) {
      s.id = typeof s.id === "string" ? s.id : makeId();
      s.name = typeof s.name === "string" && s.name.trim() ? s.name.trim() : t("sessionBase");
      s.createdAt = typeof s.createdAt === "number" ? s.createdAt : Date.now();
      s.lines = Array.isArray(s.lines) ? s.lines : [];
    }
  }

  if (!state.activeSessionId || !state.sessions.some((s) => s.id === state.activeSessionId)) {
    state.activeSessionId = state.sessions[0].id;
  }
  persistState();
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } finally {
    updateStorageUsage();
  }
}

function getLocalStorageUsedBytes() {
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (typeof key !== "string") continue;
      const value = localStorage.getItem(key) || "";
      bytes += (key.length + value.length) * 2;
    }
  } catch {
    return 0;
  }
  return bytes;
}

function formatMegaBytes(bytes) {
  return (bytes / BYTES_IN_MB).toFixed(2);
}

function isStorageOverflowed() {
  return getLocalStorageUsedBytes() >= STORAGE_STOP_BYTES;
}

function showStorageOverflowAlert() {
  if (showingStorageOverflowAlert) return;
  showingStorageOverflowAlert = true;
  try {
    alert(STORAGE_OVERFLOW_ALERT_TEXT);
  } finally {
    showingStorageOverflowAlert = false;
  }
}

function stopForStorageOverflow() {
  stopListening();
  setStatus("error", STORAGE_OVERFLOW_ALERT_TEXT);
  showStorageOverflowAlert();
}

function updateStorageUsage() {
  if (!els.storageUsage) return;
  const usedMb = formatMegaBytes(getLocalStorageUsedBytes());
  els.storageUsage.textContent = t("storageUsage", {
    used: usedMb,
    total: String(LOCAL_STORAGE_CAP_MB),
  });
}

function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeSession(name) {
  return {
    id: makeId(),
    name,
    createdAt: Date.now(),
    lines: [],
  };
}

function getActiveSession() {
  return state.sessions.find((s) => s.id === state.activeSessionId) || null;
}

function getActiveSessionName() {
  const s = getActiveSession();
  return s?.name?.replace(/[^\p{L}\p{N}_-]+/gu, "_") || "session";
}

function createSession() {
  interimText = "";
  const num = state.sessions.length + 1;
  const session = makeSession(`${t("sessionBase")} ${num}`);
  state.sessions.push(session);
  state.activeSessionId = session.id;
  persistState();
  renderSessions();
  renderTranscript();
}

function deleteActiveSession() {
  const active = getActiveSession();
  if (!active) return;

  interimText = "";
  state.sessions = state.sessions.filter((s) => s.id !== active.id);
  if (!state.sessions.length) state.sessions.push(makeSession(`${t("sessionBase")} 1`));
  state.activeSessionId = state.sessions[0].id;
  persistState();
  renderSessions();
  renderTranscript();
}

function switchSession(sessionId) {
  if (state.activeSessionId === sessionId) return;
  interimText = "";
  state.activeSessionId = sessionId;
  persistState();
  renderSessions();
  renderTranscript();
}

function renderSessions() {
  els.sessionTabs.innerHTML = "";
  for (const session of state.sessions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "session-tab" + (session.id === state.activeSessionId ? " is-active" : "");
    btn.textContent = session.name;
    btn.title = session.name;
    btn.addEventListener("click", () => switchSession(session.id));
    els.sessionTabs.append(btn);
  }
}

function createRecognition() {
  const rec = new SpeechRecognitionCtor();
  rec.lang = state.lang;
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  rec.onstart = () => {
    starting = false;
    listening = true;
    hideGrantAccessButton();
    markRecognitionTextActivity();
    setStatus("active", isVirtualMicMode() ? t("listeningToVirtualMic") : t("listeningToMic"));
    syncButtons();
  };

  rec.onaudiostart = () => {};

  rec.onspeechstart = () => {
    setStatus("active", t("speechDetected"));
  };

  rec.onresult = (event) => {
    const session = getActiveSession();
    if (!session) return;
    if (isStorageOverflowed()) {
      stopForStorageOverflow();
      return;
    }

    let changed = false;
    let interim = "";
    const previousInterim = interimText;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = (result[0]?.transcript || "").trim();
      if (!text) continue;

      if (result.isFinal) {
        session.lines.push({ time: nowTime(), text });
        changed = true;
        if (isStorageOverflowed()) {
          persistState();
          renderTranscript();
          stopForStorageOverflow();
          return;
        }
      } else {
        interim += (interim ? " " : "") + text;
      }
    }

    interimText = interim;
    if (changed || interimText !== previousInterim) {
      markRecognitionTextActivity();
    }
    if (changed) {
      persistState();
      if (isStorageOverflowed()) {
        renderTranscript();
        stopForStorageOverflow();
        return;
      }
    }
    renderTranscript();
  };

  rec.onerror = (event) => {
    if (!wantListening) return;

    if (
      silentRestartPending &&
      (event.error === "aborted" || event.error === "no-speech")
    ) {
      return;
    }

    if (event.error === "no-speech") {
      setStatus("active", isVirtualMicMode() ? t("listeningToVirtualMic") : t("listeningToMic"));
      return;
    }

    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      wantListening = false;
      starting = false;
      listening = false;
      stopTabAudioCapture();
      if (isVirtualMicMode()) showGrantAccessButton();
      setStatus("error", isVirtualMicMode() ? t("micAccessBlockedVirtual") : t("micAccessBlocked"));
    } else {
      setStatus("error", speechErrorMessage(event.error));
    }
    syncButtons();
  };

  rec.onend = () => {
    const wasSilentRestart = silentRestartPending;
    silentRestartPending = false;
    stopRecognitionIdleWatchdog();
    listening = false;
    starting = false;
    if (!wasSilentRestart) {
      interimText = "";
      renderTranscript();
    }
    syncButtons();
    if (wantListening) {
      restartRecognitionSoon(wasSilentRestart ? SILENT_RESTART_DELAY_MS : undefined, {
        silent: wasSilentRestart,
      });
    } else {
      stopTabAudioCapture();
      setStatus("idle", t("stopped"));
    }
  };

  return rec;
}

async function startListening() {
  if (isStorageOverflowed()) {
    stopForStorageOverflow();
    return;
  }
  if (!SpeechRecognitionCtor) {
    setStatus("error", t("webSpeechUnavailable"));
    return;
  }
  if (listening || starting) return;

  wantListening = true;
  starting = true;
  markRecognitionTextActivity();
  syncButtons();
  setStatus(
    "loading",
    isVirtualMicMode() ? t("startingRecognitionVirtual") : t("startingRecognition")
  );

  try {
    if (!wantListening) {
      starting = false;
      syncButtons();
      return;
    }
    if (!recognition) recognition = createRecognition();
    recognition.lang = state.lang;
    if (isVirtualMicMode()) {
      await startRecognitionWithVirtualMic();
    } else {
      await ensureTabAudioCapture();
      startRecognitionWithTabAudio();
    }
  } catch (err) {
    starting = false;
    wantListening = false;
    stopTabAudioCapture();
    handleRecognitionStartError(err);
    syncButtons();
  }
}

function stopListening() {
  wantListening = false;
  starting = false;
  silentRestartPending = false;
  stopRecognitionIdleWatchdog();
  interimText = "";
  if (recognition && (listening || starting)) {
    try {
      recognition.stop();
    } catch {
      // no-op
    }
  }
  stopTabAudioCapture();
  if (!listening) setStatus("idle", t("stopped"));
  syncButtons();
}

async function ensureTabAudioCapture({ force = false } = {}) {
  if (!force && capturedTabAudioTrack?.readyState === "live") {
    return capturedTabAudioTrack;
  }

  if (!TARGET_TAB_ID) throw new Error(t("noTargetTab"));
  if (!chrome.tabCapture?.getMediaStreamId) {
    throw new Error(t("tabCaptureUnavailable"));
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("getUserMedia is not supported in this browser.");
  }

  stopTabAudioCapture();

  const streamId = await chrome.tabCapture.getMediaStreamId({
    targetTabId: TARGET_TAB_ID,
  });
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId,
      },
    },
    video: false,
  });
  const track = stream.getAudioTracks()[0];
  if (!track || track.readyState !== "live") {
    stream.getTracks().forEach((streamTrack) => streamTrack.stop());
    throw new Error(t("noTabAudioTrack"));
  }

  capturedTabStream = stream;
  capturedTabAudioTrack = track;
  track.addEventListener("ended", () => {
    if (capturedTabAudioTrack === track) {
      capturedTabAudioTrack = null;
      capturedTabStream = null;
    }
  });

  await preserveCapturedTabPlayback(stream);
  return track;
}

async function preserveCapturedTabPlayback(stream) {
  closeTabAudioPlayback();
  if (!AudioContextCtor) return;

  tabAudioContext = new AudioContextCtor();
  tabAudioSource = tabAudioContext.createMediaStreamSource(stream);
  tabAudioSource.connect(tabAudioContext.destination);
  if (tabAudioContext.state === "suspended") {
    await tabAudioContext.resume().catch(() => {});
  }
}

function closeTabAudioPlayback() {
  if (tabAudioSource) {
    try {
      tabAudioSource.disconnect();
    } catch {
      // no-op
    }
    tabAudioSource = null;
  }
  const ctx = tabAudioContext;
  tabAudioContext = null;
  if (ctx && ctx.state !== "closed") {
    ctx.close().catch(() => {});
  }
}

function stopTabAudioCapture() {
  const stream = capturedTabStream;
  capturedTabStream = null;
  capturedTabAudioTrack = null;
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
  closeTabAudioPlayback();
}

function startRecognitionWithTabAudio() {
  if (!capturedTabAudioTrack || capturedTabAudioTrack.readyState !== "live") {
    throw new Error(t("noTabAudioTrack"));
  }
  recognition.start(capturedTabAudioTrack);
}

async function startRecognitionWithVirtualMic() {
  stopTabAudioCapture();
  await applyOutputDeviceToCurrentTab({ quiet: true });
  recognition.start();
  refreshOutputDevices({ requestPermission: false }).catch(() => {});
}

async function refreshOutputDevices({ requestPermission }) {
  const res = await chrome.runtime.sendMessage({
    type: "GET_TAB_OUTPUT_DEVICES",
    requestPermission: Boolean(requestPermission),
    tabId: TARGET_TAB_ID,
  });
  if (!res?.ok) throw new Error(res?.error || t("failedReadOutputDevices"));
  outputDevices = Array.isArray(res.devices) ? res.devices : [];
  renderOutputDevices();

  if (requestPermission) {
    if (res.speakerSelectionAllowed === false) {
      setStatus("error", t("speakerSelectionBlocked"));
      return;
    }
    const permissionError = String(res.permissionError || "").trim();
    if (permissionError) {
      setStatus("error", t("outputDevicesLimitedByPermission", { error: permissionError }));
      return;
    }
    if (outputDevices.length <= 1) {
      setStatus("error", t("outputDevicesLimitedNoPermission"));
    }
  }
}

function renderOutputDevices() {
  let selected = state.outputSinkId || "";
  els.outputDevice.innerHTML = "";

  const defaultOpt = document.createElement("option");
  defaultOpt.value = "";
  defaultOpt.textContent = t("defaultOutputDevice");
  els.outputDevice.append(defaultOpt);

  for (const device of outputDevices) {
    const opt = document.createElement("option");
    opt.value = device.deviceId;
    opt.textContent = device.label || `${t("outputPrefix")} ${device.deviceId.slice(0, 8)}`;
    els.outputDevice.append(opt);
  }

  if (selected) {
    let match = outputDevices.find((device) => device.deviceId === selected);
    if (!match && state.outputSinkLabel) {
      match = outputDevices.find((device) => device.label === state.outputSinkLabel);
      if (match) {
        selected = match.deviceId;
        state.outputSinkId = match.deviceId;
        persistState();
      }
    }
    if (!match) {
      const opt = document.createElement("option");
      opt.value = selected;
      opt.textContent = state.outputSinkLabel || t("selectedDevice");
      els.outputDevice.append(opt);
    }
  }

  els.outputDevice.value = selected;
}

async function applyOutputDeviceToCurrentTab({ quiet = false } = {}) {
  if (applyingTabSink) return;
  applyingTabSink = true;
  syncButtons();
  try {
    const sinkId = state.outputSinkId || "";
    const res = await chrome.runtime.sendMessage({
      type: "APPLY_TAB_OUTPUT_DEVICE",
      sinkId,
      tabId: TARGET_TAB_ID,
    });
    if (!res?.ok) throw new Error(res?.error || t("failedApplyOutputDevice"));

    const applied = Number(res.applied || 0);
    const failed = Number(res.failed || 0);
    if (quiet) return;

    const label = sinkId ? t("selectedDevice") : t("defaultDevice");
    if (applied > 0) {
      const details =
        failed > 0
          ? t("appliedAndFailedDetails", { applied, failed })
          : t("appliedElementsDetails", { applied });
      setStatus("active", t("outputSwitched", { label, details }));
    } else if (failed > 0) {
      const err = res.firstError ? ` ${res.firstError}.` : "";
      if (isSpeakerSelectionBlocked(res.firstError)) {
        setStatus("error", t("speakerSelectionBlocked"));
      } else {
        setStatus("error", t("outputDeviceNotApplied", { error: err }));
      }
    } else {
      setStatus("error", t("noPlayableMedia"));
    }
  } finally {
    applyingTabSink = false;
    syncButtons();
  }
}

function isSpeakerSelectionBlocked(errorText) {
  const txt = String(errorText || "").toLowerCase();
  if (!txt) return false;
  return (
    txt.includes("notallowederror") ||
    txt.includes("speaker-selection") ||
    txt.includes("permissions policy") ||
    txt.includes("permission policy")
  );
}

function getTargetTabIdFromUrl() {
  try {
    const tabId = Number(new URLSearchParams(location.search).get("tabId"));
    return Number.isInteger(tabId) && tabId > 0 ? tabId : null;
  } catch {
    return null;
  }
}

function getTargetTabTitleFromUrl() {
  try {
    return (new URLSearchParams(location.search).get("tabTitle") || "").trim();
  } catch {
    return "";
  }
}

function handleRecognitionStartError(err) {
  const msg = String(err?.message || err || "");
  const lower = msg.toLowerCase();
  if (lower.includes("no-speech")) {
    setStatus("active", isVirtualMicMode() ? t("listeningToVirtualMic") : t("listeningToMic"));
    return;
  }
  if (lower.includes("not-allowed") || lower.includes("permission")) {
    if (isVirtualMicMode()) showGrantAccessButton();
    setStatus(
      "error",
      isVirtualMicMode() ? t("speechPermissionDeniedVirtual") : t("speechPermissionDenied")
    );
    return;
  }
  setStatus("error", t("cannotStartRecognition", { error: msg }));
}

function markRecognitionTextActivity() {
  lastRecognitionTextAt = Date.now();
  scheduleRecognitionIdleWatchdog();
}

function scheduleRecognitionIdleWatchdog() {
  stopRecognitionIdleWatchdog();
  if (!wantListening || (!listening && !starting)) return;
  recognitionIdleTimer = setTimeout(checkRecognitionIdle, RECOGNITION_IDLE_RESTART_MS);
}

function stopRecognitionIdleWatchdog() {
  if (recognitionIdleTimer === null) return;
  clearTimeout(recognitionIdleTimer);
  recognitionIdleTimer = null;
}

function checkRecognitionIdle() {
  recognitionIdleTimer = null;
  if (!wantListening || (!listening && !starting) || !recognition) return;

  const idleFor = Date.now() - lastRecognitionTextAt;
  if (idleFor < RECOGNITION_IDLE_RESTART_MS) {
    recognitionIdleTimer = setTimeout(
      checkRecognitionIdle,
      RECOGNITION_IDLE_RESTART_MS - idleFor
    );
    return;
  }

  silentRestartRecognition();
}

function silentRestartRecognition() {
  if (!wantListening || (!listening && !starting) || !recognition) return;
  silentRestartPending = true;
  stopRecognitionIdleWatchdog();
  try {
    recognition.stop();
  } catch (err) {
    silentRestartPending = false;
    setStatus("error", t("reconnectFailed", { error: err?.message || String(err) }));
    syncButtons();
  }
}

function restartRecognitionSoon(delayMs = 250, { silent = false } = {}) {
  if (!silent) {
    setStatus("loading", isVirtualMicMode() ? t("reconnectingVirtualMic") : t("reconnectingMic"));
  }
  setTimeout(async () => {
    if (!wantListening || listening || starting || !recognition) return;
    try {
      starting = true;
      if (silent) markRecognitionTextActivity();
      recognition.lang = state.lang;
      if (isVirtualMicMode()) {
        await startRecognitionWithVirtualMic();
      } else {
        await ensureTabAudioCapture();
        startRecognitionWithTabAudio();
      }
    } catch (err) {
      starting = false;
      wantListening = false;
      stopTabAudioCapture();
      setStatus("error", t("reconnectFailed", { error: err?.message || String(err) }));
    }
    syncButtons();
  }, delayMs);
}

function speechErrorMessage(code) {
  switch (code) {
    case "audio-capture":
      return isVirtualMicMode() ? t("noVirtualMicrophoneDetected") : t("noMicrophoneDetected");
    case "network":
      return t("speechServiceNetworkError");
    case "not-allowed":
      return isVirtualMicMode() ? t("microphonePermissionDenied") : t("tabAudioPermissionDenied");
    case "service-not-allowed":
      return t("speechServiceBlocked");
    case "no-speech":
      return t("noSpeechDetected");
    case "aborted":
      return t("recognitionAborted");
    default:
      return t("speechRecognitionError", { code });
  }
}

function showGrantAccessButton() {
  showGrantButton = true;
  syncButtons();
}

function hideGrantAccessButton() {
  showGrantButton = false;
  syncButtons();
}

async function openPermissionPage() {
  try {
    const res = await chrome.runtime.sendMessage({ type: "OPEN_MIC_PERMISSION_PAGE" });
    if (!res?.ok) throw new Error(res?.error || t("failedOpenPermissionPage"));
    setStatus("loading", t("permissionPageOpened"));
  } catch (err) {
    setStatus("error", t("cannotOpenPermissionPage", { error: err?.message || String(err) }));
  }
}

function setStatus(stateName, text) {
  els.status.textContent = text;
  els.status.className = "status status--" + (stateName || "idle");
}

function syncButtons() {
  const active = listening || starting || wantListening;
  els.start.disabled = active;
  els.stop.disabled = !active;
  els.lang.disabled = starting;
  els.audioMode.disabled = active;
  els.outputDevice.disabled = applyingTabSink || active;
  els.applyOutputDevice.disabled = applyingTabSink || active;
  els.refreshDevices.disabled = applyingTabSink || active;
  els.grantAccess.hidden = !showGrantButton || !isVirtualMicMode();
}

function updateSessionsVisibility() {
  const visible = Boolean(state.sessionsVisible);
  els.sessionsBody.hidden = !visible;
  els.toggleSessions.textContent = visible ? t("hide") : t("show");
}

function updateControlsVisibility() {
  const visible = Boolean(state.controlsVisible);
  els.controlsBody.hidden = !visible;
  els.toggleControls.textContent = visible ? t("hide") : t("show");
}

function nowTime() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function renderTranscript() {
  const session = getActiveSession();
  const lines = session?.lines || [];
  els.output.innerHTML = "";
  for (const line of lines) {
    const div = document.createElement("div");
    div.className = "line";
    const ts = document.createElement("span");
    ts.className = "ts";
    ts.textContent = line.time;
    div.append(ts, document.createTextNode(line.text));
    els.output.append(div);
  }

  els.partial.textContent = interimText;
  els.output.scrollTop = els.output.scrollHeight;
}

function asText() {
  const session = getActiveSession();
  if (!session) return "";
  return session.lines.map((l) => `[${l.time}] ${l.text}`).join("\n");
}

function setLanguage(lang) {
  if (!isSupportedRecognitionLanguage(lang)) return;
  state.lang = lang;
  state.uiLang = getUiLanguageForRecognitionLang(lang);
  persistState();
  applyInterfaceLanguage();
  if (recognition) recognition.lang = state.lang;

  if (listening && recognition) {
    interimText = "";
    renderTranscript();
    setStatus("loading", t("switchingLanguage", { lang: getLanguageOption(lang).name }));
    wantListening = true;
    try {
      recognition.stop();
    } catch {
      // no-op
    }
  } else if (!starting && !wantListening) {
    setStatus("idle", t("ready"));
  }
}

function setAudioMode(mode) {
  if (!SUPPORTED_AUDIO_MODES.has(mode) || state.audioMode === mode) return;
  state.audioMode = mode;
  hideGrantAccessButton();
  if (mode === AUDIO_MODE_VIRTUAL_MIC) {
    stopTabAudioCapture();
  }
  persistState();
  applyInterfaceLanguage();
  if (mode === AUDIO_MODE_VIRTUAL_MIC) {
    refreshOutputDevices({ requestPermission: false }).catch(() => {});
  }
  if (!starting && !wantListening) {
    setStatus("idle", t("ready"));
  }
  syncButtons();
}

async function boot() {
  renderLanguageOptions();
  els.lang.value = state.lang;
  els.audioMode.value = state.audioMode;
  applyInterfaceLanguage();
  renderSessions();
  renderTranscript();
  if (isVirtualMicMode()) {
    await refreshOutputDevices({ requestPermission: false }).catch(() => {});
  }
  syncButtons();

  if (!SpeechRecognitionCtor) {
    setStatus("error", t("webSpeechUnavailable"));
  } else {
    setStatus("idle", t("ready"));
  }
}

boot().catch((err) => {
  setStatus("error", t("initializationFailed", { error: err?.message || String(err) }));
});
