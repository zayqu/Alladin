import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { publicHttp } from "../api/http";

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

      fetchCurrencies: async () => {
        try {
          const { data } = await publicHttp.get("/v1/getActiveCurrencies", { timeout: 6_000 });
          const list = data.currencies ?? [];
          const defaultCurrency =
            data.default_currency ?? list.find((c) => c.is_default) ?? list[0] ?? null;

          set({ list, defaultCurrency });

          const currentId = get().selectedCurrencyId;
          const stillValid = currentId && list.some((c) => sameId(c.id, currentId));
          if (!stillValid && defaultCurrency) {
            set({ selectedCurrencyId: defaultCurrency.id });
          }
        } catch {
          // silent
        }
      },

      setSelectedCurrencyId: (id) => set({ selectedCurrencyId: id }),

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
      partialize: (state) => ({ selectedCurrencyId: state.selectedCurrencyId }),
    }
  )
);
