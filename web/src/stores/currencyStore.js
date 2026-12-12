import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http.js";
import { automaticStorefrontCurrency, storefrontCurrencyId } from "@shared/storefrontCurrency.js";

export const useCurrencyStore = create(
  persist(
    (set, get) => ({
      list: [],
      defaultCurrency: null,
      selectedCurrencyId: null,
      preferredCurrencyId: null,

      fetchCurrencies: async () => {
        try {
          const { data } = await api.get("/api/v1/getActiveCurrencies");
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
        return list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
      },
    }),
    {
      name: "alladin-web-currency",
      version: 1,
      migrate: (saved) => ({ preferredCurrencyId: saved?.selectedCurrencyId ?? null }),
      partialize: (state) => ({ preferredCurrencyId: state.preferredCurrencyId }),
    }
  )
);
