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

// Preview only. Enable a GitHub release after the data files and checksums
// are published. No remote URLs, permissions, automatic requests or code.
export const githubCatalog = {
  repository: "sovenov/Transcriptor_chrome",
  revision: null,
  directory: "language-packs",
  packs: [
    { id: "fr-de", languages: ["Français", "Deutsch"], bytes: 32274593 },
    { id: "pl-cs-sk", languages: ["Polski", "Čeština", "Slovenčina"], bytes: 31813790 },
    { id: "en-es-it-pt", languages: ["Español", "Italiano", "Português"], bytes: 32201841 },
  ],
};

export function findLanguage(tag) {
  return bundledPack.languages.find(language => language.tag === tag);
}
