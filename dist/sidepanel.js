// src/sidepanel.js
var $ = (id) => document.getElementById(id);
var els = {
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
  controlsBody: $("controlsBody")
};
var SpeechRecognitionCtor = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
var AudioContextCtor = globalThis.AudioContext || globalThis.webkitAudioContext;
var TARGET_TAB_ID = getTargetTabIdFromUrl();
var TARGET_TAB_TITLE = getTargetTabTitleFromUrl();
var STORAGE_KEY = "trans_criptirator_state_v2";
var LAYOUT_VERSION = 2;
var RECOGNITION_IDLE_RESTART_MS = 6e3;
var SILENT_RESTART_DELAY_MS = 100;
var LOCAL_STORAGE_CAP_MB = 5;
var BYTES_IN_MB = 1024 * 1024;
var STORAGE_STOP_MB = 4.99;
var STORAGE_STOP_BYTES = STORAGE_STOP_MB * BYTES_IN_MB;
var STORAGE_OVERFLOW_ALERT_TEXT = "\u041F\u0430\u043C\u044F\u0442\u044C Transcriptor \u043F\u0435\u0440\u0435\u043F\u043E\u043B\u043D\u0435\u043D\u0430!";
var PRIORITY_LANGUAGE_OPTIONS = [
  { value: "en-US", short: "EN", name: "English" },
  { value: "ru-RU", short: "RU", name: "Russian" }
];
var EXTRA_LANGUAGE_OPTIONS = [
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
  { value: "zu-ZA", short: "ZU", name: "Zulu" }
].sort((a, b) => a.short.localeCompare(b.short) || a.name.localeCompare(b.name));
var LANGUAGE_OPTIONS = [...PRIORITY_LANGUAGE_OPTIONS, ...EXTRA_LANGUAGE_OPTIONS];
var SUPPORTED_LANGUAGE_VALUES = new Set(LANGUAGE_OPTIONS.map((lang) => lang.value));
var AUDIO_MODE_TAB = "tab";
var AUDIO_MODE_VIRTUAL_MIC = "virtual-mic";
var SUPPORTED_AUDIO_MODES = /* @__PURE__ */ new Set([AUDIO_MODE_TAB, AUDIO_MODE_VIRTUAL_MIC]);
var UI_TEXT = {
  ru: {
    ready: "\u0413\u043E\u0442\u043E\u0432\u043E",
    start: "\u0421\u0442\u0430\u0440\u0442",
    stop: "\u0421\u0442\u043E\u043F",
    sessions: "\u0421\u0435\u0441\u0441\u0438\u0438",
    input: "\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A",
    show: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C",
    hide: "\u0421\u043A\u0440\u044B\u0442\u044C",
    newSession: "\u041D\u043E\u0432\u0430\u044F \u0441\u0435\u0441\u0441\u0438\u044F",
    deleteSession: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0435\u0441\u0441\u0438\u044E",
    language: "\u042F\u0437\u044B\u043A \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F",
    audioMode: "\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F",
    tabAudioMode: "\u0417\u0432\u0443\u043A \u0441 \u0432\u043A\u043B\u0430\u0434\u043A\u0438",
    virtualMicAudioMode: "\u0417\u0432\u0443\u043A \u0441 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0430",
    source: "\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0430\u0443\u0434\u0438\u043E",
    tabAudioSource: "\u0422\u0435\u043A\u0443\u0449\u0430\u044F \u0432\u043A\u043B\u0430\u0434\u043A\u0430 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430",
    sourceHint: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0441\u0430\u0439\u0442, \u0437\u0430\u0442\u0435\u043C \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435",
    virtualMicHint: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u0434\u0438\u043D\u0430\u043C\u0438\u043A, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 CABLE Input. Web Speech \u0431\u0443\u0434\u0435\u0442 \u0441\u043B\u0443\u0448\u0430\u0442\u044C \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D.",
    outputDevice: "\u0412\u044B\u0445\u043E\u0434\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0432\u043A\u043B\u0430\u0434\u043A\u0438",
    applyToCurrentTab: "\u041F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0435",
    refreshDevices: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
    allowMicrophoneAccess: "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443",
    sessionBase: "\u0421\u0435\u0441\u0441\u0438\u044F",
    copy: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
    exportTxt: "\u042D\u043A\u0441\u043F\u043E\u0440\u0442 .txt",
    clear: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C",
    listeningToMic: "\u0421\u043B\u0443\u0448\u0430\u044E \u0437\u0432\u0443\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438...",
    listeningToVirtualMic: "\u0421\u043B\u0443\u0448\u0430\u044E \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D...",
    speechDetected: "\u0420\u0435\u0447\u044C \u043E\u0431\u043D\u0430\u0440\u0443\u0436\u0435\u043D\u0430...",
    micAccessBlocked: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043D\u0443\u0436\u043D\u0443\u044E \u0432\u043A\u043B\u0430\u0434\u043A\u0443 \u0447\u0435\u0440\u0435\u0437 \u043A\u043D\u043E\u043F\u043A\u0443 \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u044F \u0438 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0441\u043D\u043E\u0432\u0430.",
    micAccessBlockedVirtual: "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 '\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443' \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0435\u0433\u043E \u043D\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435.",
    stopped: "\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E",
    webSpeechUnavailable: "Web Speech API \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435.",
    startingRecognition: "\u0417\u0430\u0445\u0432\u0430\u0442\u044B\u0432\u0430\u044E \u0437\u0432\u0443\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438...",
    startingRecognitionVirtual: "\u0417\u0430\u043F\u0443\u0441\u043A\u0430\u044E \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u0435 \u0447\u0435\u0440\u0435\u0437 \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D...",
    cannotApplyOutputDevice: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u044B\u0445\u043E\u0434\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E: {error}",
    cannotRefreshOutputDevices: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430: {error}",
    switchingLanguage: "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0430\u044E \u044F\u0437\u044B\u043A \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F \u043D\u0430 {lang}...",
    speechPermissionDenied: "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u0437\u0430\u0445\u0432\u0430\u0442\u0443 \u0438\u043B\u0438 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044E \u0437\u0432\u0443\u043A\u0430 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D.",
    speechPermissionDeniedVirtual: "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044E \u0440\u0435\u0447\u0438 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 '\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443' \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u0435\u0433\u043E \u043D\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435.",
    cannotStartRecognition: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u0435 \u0440\u0435\u0447\u0438: {error}",
    reconnectingMic: "\u041F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u044E \u0437\u0432\u0443\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438...",
    reconnectingVirtualMic: "\u041F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u044E \u0432\u0438\u0440\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D...",
    reconnectFailed: "\u041F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C: {error}",
    noMicrophoneDetected: "\u0417\u0432\u0443\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.",
    noVirtualMicrophoneDetected: "\u041C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D.",
    speechServiceNetworkError: "\u0421\u0435\u0442\u0435\u0432\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430 \u0441\u0435\u0440\u0432\u0438\u0441\u0430 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F.",
    tabAudioPermissionDenied: "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u0437\u0432\u0443\u043A\u0443 \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D.",
    microphonePermissionDenied: "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u0443 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D.",
    speechServiceBlocked: "\u0421\u0435\u0440\u0432\u0438\u0441 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F \u0440\u0435\u0447\u0438 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D.",
    noSpeechDetected: "\u0420\u0435\u0447\u044C \u043D\u0435 \u043E\u0431\u043D\u0430\u0440\u0443\u0436\u0435\u043D\u0430.",
    recognitionAborted: "\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u0435 \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u043E.",
    speechRecognitionError: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0432\u0430\u043D\u0438\u044F \u0440\u0435\u0447\u0438: {code}",
    copiedSession: "\u0421\u0435\u0441\u0441\u0438\u044F \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430 \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430.",
    storageUsage: "\u0437\u0430\u043D\u044F\u0442\u043E \u043F\u0430\u043C\u044F\u0442\u0438 {used}/{total}mb",
    initializationFailed: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0438\u043D\u0438\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438: {error}",
    tabCaptureUnavailable: "\u0417\u0430\u0445\u0432\u0430\u0442 \u0430\u0443\u0434\u0438\u043E \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435.",
    noTargetTab: "\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0430-\u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u043D\u0430 \u043D\u0443\u0436\u043D\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435.",
    noTabAudioTrack: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0430\u0443\u0434\u0438\u043E\u0442\u0440\u0435\u043A \u0432\u043A\u043B\u0430\u0434\u043A\u0438.",
    failedReadOutputDevices: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0441\u043F\u0438\u0441\u043E\u043A \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432.",
    outputDevicesLimitedByPermission: "\u0421\u043F\u0438\u0441\u043E\u043A \u0432\u044B\u0445\u043E\u0434\u043E\u0432 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D: {error}. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0434\u043B\u044F \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0438 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0435 \u0441\u043F\u0438\u0441\u043E\u043A.",
    outputDevicesLimitedNoPermission: "\u0421\u043F\u0438\u0441\u043E\u043A \u0432\u044B\u0445\u043E\u0434\u043E\u0432 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0434\u043B\u044F \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430.",
    speakerSelectionBlocked: "\u0421\u0430\u0439\u0442 \u0431\u043B\u043E\u043A\u0438\u0440\u0443\u0435\u0442 speaker-selection. \u041D\u0430 \u044D\u0442\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \u043D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u0438\u043D\u0443\u0434\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0434\u0438\u043D\u0430\u043C\u0438\u043A.",
    selectedDevice: "\u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E",
    defaultDevice: "\u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    defaultOutputDevice: "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0432\u044B\u0432\u043E\u0434\u0430 \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
    outputPrefix: "\u0412\u044B\u0445\u043E\u0434",
    outputSwitched: "\u0412\u044B\u0432\u043E\u0434 \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0435\u043D \u043D\u0430 {label}{details}.",
    outputDeviceNotApplied: "\u0412\u044B\u0445\u043E\u0434\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u043D\u0435 \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u043E \u043D\u0430 \u044D\u0442\u043E\u0439 \u0432\u043A\u043B\u0430\u0434\u043A\u0435.{error}",
    noPlayableMedia: "\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0432\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u0438\u043C\u044B\u0445 \u0430\u0443\u0434\u0438\u043E/\u0432\u0438\u0434\u0435\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432. \u0417\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 \u043C\u0435\u0434\u0438\u0430 \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u041F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u0441\u043D\u043E\u0432\u0430.",
    failedApplyOutputDevice: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u0438\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u044B\u0445\u043E\u0434\u043D\u043E\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E.",
    appliedAndFailedDetails: " ({applied} \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u043E, {failed} \u0441 \u043E\u0448\u0438\u0431\u043A\u043E\u0439)",
    appliedElementsDetails: " ({applied} \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432)",
    failedOpenPermissionPage: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0439.",
    permissionPageOpened: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0439 \u043E\u0442\u043A\u0440\u044B\u0442\u0430. \u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D \u0438 \u0432\u0435\u0440\u043D\u0438\u0442\u0435\u0441\u044C.",
    cannotOpenPermissionPage: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0439: {error}"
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
    virtualMicHint: "Select a virtual speaker, for example CABLE Input. Web Speech will listen to the matching virtual microphone.",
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
    micAccessBlocked: "Cannot capture tab audio. Open the source tab through the extension button and try again.",
    micAccessBlockedVirtual: "Microphone access is blocked. Click 'Allow microphone access' and allow it in the opened tab.",
    stopped: "Stopped",
    webSpeechUnavailable: "Web Speech API is not available in this browser.",
    startingRecognition: "Capturing tab audio...",
    startingRecognitionVirtual: "Starting recognition through virtual microphone...",
    cannotApplyOutputDevice: "Cannot apply output device: {error}",
    cannotRefreshOutputDevices: "Cannot refresh output devices: {error}",
    switchingLanguage: "Switching language to {lang}...",
    speechPermissionDenied: "Tab audio capture or speech recognition permission was denied.",
    speechPermissionDeniedVirtual: "Speech recognition permission denied. Click 'Allow microphone access' and allow it in the opened tab.",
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
    outputDevicesLimitedByPermission: "Output list is limited: {error}. Allow microphone for this tab and refresh devices.",
    outputDevicesLimitedNoPermission: "Output list is limited. Allow microphone for this tab and click Refresh devices.",
    speakerSelectionBlocked: "This site blocks speaker-selection, so forcing output device on this tab is not possible.",
    selectedDevice: "selected device",
    defaultDevice: "default device",
    defaultOutputDevice: "Default output device",
    outputPrefix: "Output",
    outputSwitched: "Output switched to {label}{details}.",
    outputDeviceNotApplied: "Output device was not applied on this tab.{error}",
    noPlayableMedia: "No playable audio/video elements found. Start media on the tab, then click Apply again.",
    failedApplyOutputDevice: "Failed to apply output device.",
    appliedAndFailedDetails: " ({applied} applied, {failed} failed)",
    appliedElementsDetails: " ({applied} elements)",
    failedOpenPermissionPage: "Failed to open permission page.",
    permissionPageOpened: "Permission page opened. Allow microphone there, then return.",
    cannotOpenPermissionPage: "Cannot open permission page: {error}"
  }
};
var recognition = null;
var wantListening = false;
var listening = false;
var starting = false;
var recognitionIdleTimer = null;
var lastRecognitionTextAt = 0;
var silentRestartPending = false;
var showingStorageOverflowAlert = false;
var showGrantButton = false;
var outputDevices = [];
var applyingTabSink = false;
var capturedTabStream = null;
var capturedTabAudioTrack = null;
var tabAudioContext = null;
var tabAudioSource = null;
var interimText = "";
var state = loadState();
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
  const browserLanguages = Array.isArray(navigator.languages) ? navigator.languages : [navigator.language];
  return browserLanguages.some((lang) => String(lang || "").toLowerCase().startsWith("ru")) ? "ru-RU" : "en-US";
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
  a.download = `${getActiveSessionName()}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/:/g, "-")}.txt`;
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
  refreshOutputDevices({ requestPermission: false }).catch(() => {
  });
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
  state.lang = isSupportedRecognitionLanguage(state.lang) ? state.lang : getDefaultRecognitionLanguage();
  state.uiLang = getUiLanguageForRecognitionLang(state.lang);
  state.audioMode = SUPPORTED_AUDIO_MODES.has(state.audioMode) ? state.audioMode : AUDIO_MODE_TAB;
  state.outputSinkId = typeof state.outputSinkId === "string" ? state.outputSinkId : "";
  state.outputSinkLabel = typeof state.outputSinkLabel === "string" ? state.outputSinkLabel : "";
  delete state.settingsVisible;
  delete state.llmEndpoint;
  delete state.llmModel;
  delete state.llmPrompt;
  delete state.llmVisible;
  delete state.llmSettingsVisible;
  delete state.llmResponseVisible;
  delete state.altHotkeysEnabled;
  state.sessionsVisible = typeof state.sessionsVisible === "boolean" ? state.sessionsVisible : true;
  state.controlsVisible = typeof state.controlsVisible === "boolean" ? state.controlsVisible : true;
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
    total: String(LOCAL_STORAGE_CAP_MB)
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
    lines: []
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
  rec.onaudiostart = () => {
  };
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
    if (silentRestartPending && (event.error === "aborted" || event.error === "no-speech")) {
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
      restartRecognitionSoon(wasSilentRestart ? SILENT_RESTART_DELAY_MS : void 0, {
        silent: wasSilentRestart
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
    targetTabId: TARGET_TAB_ID
  });
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId
      }
    },
    video: false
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
    await tabAudioContext.resume().catch(() => {
    });
  }
}
function closeTabAudioPlayback() {
  if (tabAudioSource) {
    try {
      tabAudioSource.disconnect();
    } catch {
    }
    tabAudioSource = null;
  }
  const ctx = tabAudioContext;
  tabAudioContext = null;
  if (ctx && ctx.state !== "closed") {
    ctx.close().catch(() => {
    });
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
  refreshOutputDevices({ requestPermission: false }).catch(() => {
  });
}
async function refreshOutputDevices({ requestPermission }) {
  const res = await chrome.runtime.sendMessage({
    type: "GET_TAB_OUTPUT_DEVICES",
    requestPermission: Boolean(requestPermission),
    tabId: TARGET_TAB_ID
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
      tabId: TARGET_TAB_ID
    });
    if (!res?.ok) throw new Error(res?.error || t("failedApplyOutputDevice"));
    const applied = Number(res.applied || 0);
    const failed = Number(res.failed || 0);
    if (quiet) return;
    const label = sinkId ? t("selectedDevice") : t("defaultDevice");
    if (applied > 0) {
      const details = failed > 0 ? t("appliedAndFailedDetails", { applied, failed }) : t("appliedElementsDetails", { applied });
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
  return txt.includes("notallowederror") || txt.includes("speaker-selection") || txt.includes("permissions policy") || txt.includes("permission policy");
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
  if (!wantListening || !listening && !starting) return;
  recognitionIdleTimer = setTimeout(checkRecognitionIdle, RECOGNITION_IDLE_RESTART_MS);
}
function stopRecognitionIdleWatchdog() {
  if (recognitionIdleTimer === null) return;
  clearTimeout(recognitionIdleTimer);
  recognitionIdleTimer = null;
}
function checkRecognitionIdle() {
  recognitionIdleTimer = null;
  if (!wantListening || !listening && !starting || !recognition) return;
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
  if (!wantListening || !listening && !starting || !recognition) return;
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
  const d = /* @__PURE__ */ new Date();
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
    refreshOutputDevices({ requestPermission: false }).catch(() => {
    });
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
    await refreshOutputDevices({ requestPermission: false }).catch(() => {
    });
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
