import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { publicHttp } from "../api/http";
import { automaticStorefrontCurrency, storefrontCountry, storefrontCurrencyId } from "@shared/storefrontCurrency.js";

function sameId(a, b) {
  if (a == null || b == null) return false;
  return String(a) === String(b);
}

/** Same behaviour as web `currencyStore` — uses public `getActiveCurrencies`. */
export const useCurrencyStore = create(
  persist(
    (set, get) => ({
      list: [],
      defaultCurrency: null,
      /** ISO code of the visitor's country, for sensible starting values in forms. */
      country: null,
      selectedCurrencyId: null,
      preferredCurrencyId: null,

      fetchCurrencies: async () => {
        try {
          const { data } = await publicHttp.get("/v1/getActiveCurrencies", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }, timeout: 20_000 });
          const list = data.currencies ?? [];
          const defaultCurrency = automaticStorefrontCurrency(list, data.default_currency, data.local);
          set((state) => ({
            list,
            defaultCurrency,
            country: storefrontCountry(data.local),
            selectedCurrencyId: storefrontCurrencyId(list, state.preferredCurrencyId, defaultCurrency),
          }));
        } catch {
          // silent
        }
      },

      /** Choosing the currency of the own country is no special wish: it follows the country again. */
      setSelectedCurrencyId: (id) => set((state) => {
        const wish = String(id) === String(state.defaultCurrency?.id) ? null : id;
        return { preferredCurrencyId: wish, selectedCurrencyId: storefrontCurrencyId(state.list, wish, state.defaultCurrency) };
      }),

      getSelectedCurrency: () => {
        const { list, selectedCurrencyId, defaultCurrency } = get();
        return (
          list.find((c) => sameId(c.id, selectedCurrencyId)) ?? defaultCurrency ?? list[0] ?? null
        );
      },
    }),
    {
      name: "alladin-mobile-currency",
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      // Earlier versions saved the automatic currency as if the customer had chosen it, so start automatic again.
      migrate: () => ({ preferredCurrencyId: null }),
      // The last known currency is kept too, so prices and products still match without internet.
      partialize: ({ preferredCurrencyId, selectedCurrencyId, list, defaultCurrency, country }) => ({ preferredCurrencyId, selectedCurrencyId, list, defaultCurrency, country }),
      skipHydration: true,
    }
  )
);
