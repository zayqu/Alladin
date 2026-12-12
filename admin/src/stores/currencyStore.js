import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http";

export const useCurrencyStore = create(
  persist(
    (set, get) => ({
      list: [],
      defaultCurrency: null,
      selectedCurrencyId: null,
      loading: false,
      error: null,

      fetchCurrencies: async () => {
        set({ loading: true, error: null });
        try {
          const { data } = await api.get("/api/v1/getActiveCurrencies");
          const list = data.currencies ?? [];
          const defaultCurrency = list.find((c) => String(c.id) === String(data.default_currency?.id))
            ?? list.find((c) => c.is_default)
            ?? list.find((c) => c.code === "USD")
            ?? list[0] ?? null;

          set(({ selectedCurrencyId }) => ({
            list,
            defaultCurrency,
            selectedCurrencyId: list.find((c) => String(c.id) === String(selectedCurrencyId))?.id ?? null,
            loading: false,
          }));
        } catch (e) {
          set({
            loading: false,
            error: e?.response?.data?.error ?? e.message ?? "Could not load currencies",
          });
        }
      },

      setSelectedCurrencyId: (id) => set({ selectedCurrencyId: id }),

      /** Resolved currency for display (selected or default). */
      getSelectedCurrency: () => {
        const { list, selectedCurrencyId, defaultCurrency } = get();
        return list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
      },
    }),
    {
      name: "alladin-admin-currency",
      partialize: (state) => ({ selectedCurrencyId: state.selectedCurrencyId }),
    }
  )
);
