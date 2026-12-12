import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { publicHttp } from "../api/http";
import { automaticStorefrontCurrency, storefrontCurrencyId } from "@shared/storefrontCurrency.js";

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
      selectedCurrencyId: null,
      preferredCurrencyId: null,

      fetchCurrencies: async () => {
        try {
          const { data } = await publicHttp.get("/v1/getActiveCurrencies", { timeout: 6_000 });
          const list = data.currencies ?? [];
          const defaultCurrency = automaticStorefrontCurrency(list, data.default_currency);
          set((state) => ({
            list,
            defaultCurrency,
            selectedCurrencyId: storefrontCurrencyId(list, state.preferredCurrencyId, defaultCurrency),
          }));
        } catch {
          // silent
        }
      },

      setSelectedCurrencyId: (id) => set((state) => ({
        preferredCurrencyId: id,
        selectedCurrencyId: storefrontCurrencyId(state.list, id, state.defaultCurrency),
      })),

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
      version: 1,
      migrate: (saved) => ({ preferredCurrencyId: saved?.selectedCurrencyId ?? null }),
      partialize: (state) => ({ preferredCurrencyId: state.preferredCurrencyId }),
      skipHydration: true,
    }
  )
);
