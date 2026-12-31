import { language, setLanguage } from "@shared/i18n/translate.js";
import { startLanguage } from "@shared/i18n/languages.js";

const KEY = "alladin-language";
const LISTS = {
  sw: () => import("@shared/i18n/sw.json"),
  fr: () => import("@shared/i18n/fr.json"),
  pt: () => import("@shared/i18n/pt.json"),
  es: () => import("@shared/i18n/es.json"),
};

function chosen() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/** Before the first page is drawn. When the list does not come, the shop simply opens in English. */
export async function loadLanguage() {
  const code = startLanguage(chosen(), { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, locales: navigator.languages });
  try {
    if (LISTS[code]) setLanguage(code, (await LISTS[code]()).default);
  } catch { /* English */ }
  document.documentElement.lang = language();
}

export function chooseLanguage(code) {
  try { localStorage.setItem(KEY, code); } catch { return; }
  window.location.reload();
}
