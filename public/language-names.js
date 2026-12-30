// Model identifiers are passed to TinyASR verbatim. Use standard language
// identifiers only for display, including the non-BCP-47 codes in some models.
const aliases = {
  sr: "sr-Cyrl", sr_latn: "sr-Latn", "no-Bokmål": "nb", "no-Nynorsk": "nn",
};
const variants = {
  "ar-Levantine": ["Levantine", "левантийский", "левантійська"],
  "ar-Gulf": ["Gulf", "Персидский залив", "Перська затока"],
  "ku-Kurmanji": ["Kurmanji", "курманджи", "курманджі"],
  "ku-Sorani": ["Sorani", "сорани", "сорані"],
  "uz-Latin-Russian": ["mixed", "смешанный", "змішана"],
};
const names = new Map();

function displayName(code, locale) {
  if (!names.has(locale)) names.set(locale, new Intl.DisplayNames(locale, { type: "language" }));
  const value = names.get(locale).of(code) || code;
  return value[0].toLocaleUpperCase(locale) + value.slice(1);
}

export function languageName(code, locale) {
  const variant = variants[code];
  if (!variant) return displayName(aliases[code] || code, locale);
  const index = { ru: 1, uk: 2 }[locale.split("-")[0]] || 0;
  return displayName(code.split("-")[0], locale) + " (" + variant[index] + ")";
}

export function packDescription(codes, locale) {
  const groups = [...new Set(codes.map(code => code.split(/[-_]/)[0]))];
  // English is already included. Lead with the new languages.
  if (groups[0] === "en") groups.push(groups.shift());
  const label = groups.map(code => displayName(code, locale)).join(", ");
  const options = codes.map(code => languageName(code, locale)).join(", ");
  const words = [label, options, ...codes];
  for (const code of groups) words.push(displayName(code, "en"), displayName(code, code));
  return { label, options, keywords: words.join(" ").toLowerCase(), variants: codes.length > groups.length };
}
