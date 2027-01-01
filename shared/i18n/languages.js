/**
 * The languages we have, each by its own name; `english` is only for searching. A new one: a list `<code>.json`, a line here,
 * and the countries below. The list can grow: no page shows all of them at once, they stand in a list that opens.
 */
export const LANGUAGES = [
  { code: "en", name: "English", english: "English" },
  { code: "sw", name: "Kiswahili", english: "Swahili" },
  { code: "fr", name: "Français", english: "French" },
  { code: "pt", name: "Português", english: "Portuguese" },
  { code: "es", name: "Español", english: "Spanish" },
];

export const languageName = (code) => LANGUAGES.find((language) => language.code === code)?.name ?? code;

/** Where most people read this language: the time zones of those countries. */
const ZONES = {
  sw: "Africa/Dar_es_Salaam",
  fr: `Europe/Paris Europe/Monaco Africa/Dakar Africa/Abidjan Africa/Bamako Africa/Ouagadougou Africa/Niamey Africa/Lome Africa/Porto-Novo
    Africa/Conakry Africa/Kinshasa Africa/Lubumbashi Africa/Brazzaville Africa/Libreville Africa/Douala Africa/Ndjamena Africa/Bangui
    Africa/Bujumbura Africa/Djibouti Africa/Algiers Africa/Tunis Africa/Casablanca Indian/Antananarivo Indian/Comoro Indian/Reunion
    Indian/Mayotte America/Port-au-Prince America/Martinique America/Guadeloupe America/Cayenne Pacific/Noumea Pacific/Tahiti`,
  pt: `Europe/Lisbon Atlantic/Madeira Atlantic/Azores Atlantic/Cape_Verde Africa/Luanda Africa/Maputo Africa/Bissau Africa/Sao_Tome Asia/Dili
    America/Sao_Paulo America/Bahia America/Fortaleza America/Recife America/Belem America/Manaus America/Cuiaba America/Campo_Grande
    America/Porto_Velho America/Boa_Vista America/Rio_Branco America/Eirunepe America/Araguaina America/Maceio America/Noronha America/Santarem`,
  es: `Europe/Madrid Africa/Ceuta Atlantic/Canary Africa/Malabo America/Mexico_City America/Cancun America/Merida America/Monterrey
    America/Matamoros America/Chihuahua America/Ciudad_Juarez America/Ojinaga America/Hermosillo America/Mazatlan America/Bahia_Banderas
    America/Tijuana America/Guatemala America/El_Salvador America/Tegucigalpa America/Managua America/Costa_Rica America/Panama America/Havana
    America/Santo_Domingo America/Puerto_Rico America/Bogota America/Caracas America/Guayaquil Pacific/Galapagos America/Lima America/La_Paz
    America/Asuncion America/Santiago America/Punta_Arenas Pacific/Easter America/Montevideo America/Buenos_Aires America/Cordoba`,
};

const have = (code) => LANGUAGES.some((language) => language.code === code);

/**
 * The language to start in: what the customer chose before, else the language of the phone or computer. English there
 * is mostly nobody's choice, so then the language of the country counts. When the country is not sure, English stays.
 */
export function startLanguage(chosen, device = {}) {
  if (have(chosen)) return chosen;
  const { timeZone = "", locales = [] } = device;
  const wishes = locales.map((locale) => String(locale).toLowerCase().split(/[-_]/)[0]);
  const wish = wishes.find((code) => code !== "en" && have(code));
  if (wish) return wish;
  if (wishes[0] && wishes[0] !== "en") return "en";
  // Windows says Nairobi for ten countries; only two of them, when named, are sure to read Kiswahili.
  if (timeZone === "Africa/Nairobi") return /-(KE|TZ)\b/i.test(locales[0] ?? "") ? "sw" : "en";
  if (timeZone.startsWith("America/Argentina/")) return "es";
  return Object.keys(ZONES).find((code) => ZONES[code].split(/\s+/).includes(timeZone)) ?? "en";
}
