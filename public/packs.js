// Only metadata is imported by the panel. A pack serves several languages,
// but TinyASR sessions take a single language code.
export const bundledPack = {
  id: "en-ru-uk",
  file: "tinyasr/en-ru-uk.tzf.gz",
  bytes: 33400935,
  languages: [
    { tag: "ru-RU", code: "ru", name: "Русский" },
    { tag: "uk-UA", code: "uk", name: "Українська" },
    { tag: "en-US", code: "en", name: "English" },
  ],
};

// File stem, compressed size, SHA-256, exact TinyASR codes from the TZF data.
// Keep this list local. Opening the panel does not request a remote catalog.
const models = [
  ["am", 36730123, "51a75b6df8bdc1b1d220015c5a9849499dfe63b8e1c59b7e9d4fa5777f6bb827", "am"],
  ["ar", 31288207, "5fe1ead077de58c3ad899b9ca8f25bf64797872ca8f8a380d41a8ed927e8cbb4", "ar ar-EG ar-Levantine ar-Gulf ar-IQ ar-MA ar-DZ ar-TN ar-LY ar-SD ar-YE ar-MR"],
  ["be", 36771925, "550c75a2e67f7d9a8f9a294a30d174ea3d4e6823035ce7905581f034c406f744", "be"],
  ["bg-sr-hr-bs-sl-mk", 36792926, "633afa5ce0d5f8395bf340c40d74135e8c688e9039d7a29b2f3793ceb1fe55a9", "bg sr sr_latn hr bs sl mk"],
  ["bn", 35834382, "acf676cdf33b97072f83224a5af7af105f1a4d86d7e448b6a4afc5d387cba791", "bn"],
  ["el", 35845004, "d3f8672c1908d2bcc34c92ee33b32ea89deea0c0e94559b923d5b4a7f3cc2361", "el"],
  ["en-es-it-pt", 32201841, "7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20", "en es it pt"],
  ["en-fa", 30111631, "026ec5da9f9eede7619f2c18e1fe2766a389dd6368f998572d2edc7cb9e36411", "en fa"],
  ["en-km", 30127841, "3c967ecf85208ef859f8610084df306b844f01a82f072aeda1413f960774d590", "en km"],
  ["fa", 35815700, "aaec798b1752cac92070a21f76ade1eb5773d118990345006f92891978a81514", "fa"],
  ["fr-de", 32274593, "bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226", "fr de"],
  ["gu-bn-pa-si-or-as", 38290793, "5199fb8981ed019731d7baa1b078043607814b9c10ee76f0ef741a4583d9c83d", "gu bn pa si or as"],
  ["he", 37799563, "dcda824d137c690816796803af6dfccaab82beb3a1d9387e446803b12aa2d365", "he"],
  ["hi-mr-ur", 31845599, "5f537351717b1770462a9d5b5c073e02a8f861b7610afcf517f7b7127cff3840", "hi hi-Deva mr mr-Deva ur"],
  ["hu-fi-et", 37774766, "1a9748a89206e1dd0d34111d36e9c26e6ce81118da9258287601adcaaebca353", "hu fi et"],
  ["id-ms", 31307751, "6182c427226c7ac59e92690fb86cde8414eba8ecb41af1d048bfb19d0e552756", "id ms"],
  ["ja", 38764152, "a45ae9ceefd835f445129186d305162ee40a2c7603b2c8bd762e4a51cbb303d7", "ja ja-Hira ja-Kana"],
  ["ka-hy", 36813389, "28977ea8f4dae34968e1bc8f717dc8c34773fdbad97e5991c4fa369e22e5d73b", "ka hy"],
  ["kk-ky", 37766871, "8cebf29c2f128fbbeed46a93681f47303dc80d0418a723671ba56fe2c2da1f06", "kk ky"],
  ["ko", 37771646, "90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0", "ko"],
  ["ku", 36787172, "9036cad19914bbdef6e57e75632c397bfea8a38fa2c247ac07098deb73e4b04a", "ku-Kurmanji ku-Sorani"],
  ["lt-lv", 36807639, "908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991", "lt lv"],
  ["mn", 36715471, "4ad0c074a4996f2e7de27a96504b5967fb53dc218b1c701c7c7b34d87f50f295", "mn"],
  ["my", 35838550, "d0deec7b8c745e5f66424c3b98e745d300b0c5f881372a040216dfcbdffda7ce", "my"],
  ["nl-sv-no-da-is-af", 38278216, "f3953e13b986071c11fc333ae6d9ca973fc0a67e9364fb5203e4ac7082e8d234", "nl sv no-Bokmål no-Nynorsk da is af"],
  ["pl-cs-sk", 31813790, "571550b959e5214de3d8426db75cf108eda63bb532795200c32f0838fbb91849", "pl cs sk"],
  ["ro-sq", 36809390, "3ded1e7a2330cf38ebabbf1521d90f91ab6f3c32fbf01be009910fc190546d91", "ro sq"],
  ["ta-te-kn-ml", 38749394, "650a602c38c3472f0edc7aed79419fa059dc1b8887dc2e49e2333503add04853", "ta te kn ml"],
  ["tg", 36742404, "33eaf337b15c98673606e8865be06aa5847c329aed16fd623ac80cdf46592785", "tg"],
  ["th-lo", 36804890, "eb8454822468b5d6b84846cd51ad92b1714278d435cefb818f8b43de68916e5c", "th lo"],
  ["tk", 36778359, "17c8a03f92f6a80f3d20536fea81b685b8fe801f7b2226c767cf0f27fb27c967", "tk"],
  ["tr-az", 31313514, "84120b4649fa4d0d44888ef149d03cac9e4cdfd895d3dd17739f07cc63c85f67", "tr az"],
  ["tt-ba", 37754690, "ef115fb5378a2dfed47504c39383fb64a57561fdc417044e1732a2959b7feb7c", "tt ba"],
  ["uz", 34192850, "525696fb30a35ca5adb5615faec55553f451b9c2aa5401b33fa15bec2ae833b6", "en uz-Latn uz-Latin-Russian uz-Cyrl"],
  ["vi", 36794081, "3181dd5e2382c447fb09e204b90dd43f5cf93d44dab32ee20bb2b162cee139bb", "vi"],
  ["yue", 39728127, "8e7cce5aed5c546930259bb7f0eb5073b72194c2a403775b5b30e00c32fec29e", "yue"],
  ["zh", 37248441, "5c381dab6ed388ac485c957835e3fe0d67edaebf00c98163b0666dabab478eea", "zh-Hans zh-Hant"],
];

export const githubCatalog = {
  repository: "sovenov/Transcriptor_chrome",
  revision: "09af642cc2d59f2d951336ea2391721252f180e0",
  directory: "language-packs",
  upstream: "https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/models/",
  packs: models.map(([id, bytes, sha256, codes]) => ({ id, bytes, sha256, codes: codes.split(" ") })),
};

// The built-in model always owns English. Prefer a dedicated model for
// Bengali or Persian if both a single and multilingual pack are installed.
export function availableLanguages(installed = new Set()) {
  const languages = new Map(bundledPack.languages.map(lang => [
    lang.code, { ...lang, packId: bundledPack.id },
  ]));
  for (const pack of githubCatalog.packs) {
    if (!installed.has(pack.id)) continue;
    for (const code of pack.codes) {
      if (!languages.has(code) || pack.id === code) {
        languages.set(code, { code, tag: code, packId: pack.id });
      }
    }
  }
  return [...languages.values()];
}

export function findLanguage(tag, installed) {
  return availableLanguages(installed).find(language => language.tag === tag);
}
