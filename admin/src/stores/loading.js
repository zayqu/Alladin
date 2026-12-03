import { create } from "zustand";

export const useLoadingStore = create((set) => ({
  isLoading: false,
  loading: false,
  setLoading: (status) =>
    set({
      isLoading: status,
      loading: status,
    }),
}));
