import { language, setLanguage } from "@shared/i18n/translate.js";
import { startLanguage } from "@shared/i18n/languages.js";

const KEY = "alladin-language";
const LISTS = {
  sw: () => Promise.all([import("@shared/i18n/sw.json"), import("@shared/i18n/countries/sw.json")]),
  fr: () => Promise.all([import("@shared/i18n/fr.json"), import("@shared/i18n/countries/fr.json")]),
  pt: () => Promise.all([import("@shared/i18n/pt.json"), import("@shared/i18n/countries/pt.json")]),
  es: () => Promise.all([import("@shared/i18n/es.json"), import("@shared/i18n/countries/es.json")]),
};

function chosen() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/** Before the first page is drawn. When the list does not come, the shop simply opens in English. */
export async function loadLanguage() {
  const code = startLanguage(chosen(), { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, locales: navigator.languages });
  try {
    setLanguage(code, ...(LISTS[code] ? await LISTS[code]() : []).map((list) => list.default));
  } catch { /* English */ }
  document.documentElement.lang = language();
}

export function chooseLanguage(code) {
  try { localStorage.setItem(KEY, code); } catch { return; }
  window.location.reload();
}
