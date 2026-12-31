import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http.js";
import { automaticStorefrontCurrency, storefrontCountry, storefrontCurrencyId } from "@shared/storefrontCurrency.js";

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
          const { data } = await api.get("/api/v1/getActiveCurrencies", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } });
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
        return list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
      },
    }),
    {
      name: "alladin-web-currency",
      version: 2,
      // Earlier versions saved the automatic currency as if the customer had chosen it, so start automatic again.
      migrate: () => ({ preferredCurrencyId: null }),
      partialize: (state) => ({ preferredCurrencyId: state.preferredCurrencyId }),
    }
  )
);
