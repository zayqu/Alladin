import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { create } from "zustand";
import { setLanguage, translate } from "@shared/i18n/translate.js";
import { startLanguage } from "@shared/i18n/languages.js";

const KEY = "alladin-language";
const LISTS = {
  sw: () => [require("@shared/i18n/sw.json"), require("@shared/i18n/countries/sw.json")],
  fr: () => [require("@shared/i18n/fr.json"), require("@shared/i18n/countries/fr.json")],
  pt: () => [require("@shared/i18n/pt.json"), require("@shared/i18n/countries/pt.json")],
  es: () => [require("@shared/i18n/es.json"), require("@shared/i18n/countries/es.json")],
};

/** The language of the app: `code` is null until the choice of the customer is read. App.js draws everything anew when it changes. */
export const useLanguage = create((set) => {
  const start = (chosen) => {
    const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions();
    const code = startLanguage(chosen, { timeZone, locales: [locale] });
    setLanguage(code, ...(LISTS[code]?.() ?? []));
    set({ code });
  };
  return {
    code: null,
    load: () => AsyncStorage.getItem(KEY).catch(() => null).then(start),
    choose: (code) => {
      void AsyncStorage.setItem(KEY, code).catch(() => {});
      start(code);
    },
  };
});

// The messages of the phone itself are not drawn by us, so they are translated on their way out.
const show = Alert.alert;
Alert.alert = (title, message, buttons, options) =>
  show(translate(title), translate(message), buttons?.map((button) => ({ ...button, text: translate(button.text) })), options);
