import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http.js";

export const useCurrencyStore = create(
  persist(
    (set, get) => ({
      list: [],
      defaultCurrency: null,
      selectedCurrencyId: null,

      fetchCurrencies: async () => {
        try {
          const { data } = await api.get("/api/v1/getActiveCurrencies");
          const list = data.currencies ?? [];
          const defaultCurrency =
            data.default_currency ?? list.find((c) => c.is_default) ?? list[0] ?? null;

          set({ list, defaultCurrency });

          const currentId = get().selectedCurrencyId;
          const stillValid = currentId && list.some((c) => c.id === currentId);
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
        return list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
      },
    }),
    {
      name: "alladin-web-currency",
      partialize: (state) => ({ selectedCurrencyId: state.selectedCurrencyId }),
    }
  )
);
