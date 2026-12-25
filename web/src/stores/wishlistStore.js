import { create } from "zustand";
import api from "@/api/http.js";

export function selectWishlistCount(state) {
  return state.items.length;
}

export const useWishlistStore = create((set, get) => ({
  items: [],
  loading: false,

  fetchWishlist: async ({ silent } = {}) => {
    if (!silent) set({ loading: true });
    try {
      const { data } = await api.get("/api/v1/customer/getWishlist");
      set({ items: data.items ?? data.wishlist ?? [] });
    } catch {
      // A failed connection is not an empty wishlist: keep what is showing.
    } finally {
      if (!silent) set({ loading: false });
    }
  },

  clearWishlist: () => set({ items: [] }),

  notifyToggle: (productId, added) => {
    if (added) {
      void get().fetchWishlist({ silent: true });
      return;
    }
    set({
      items: get().items.filter((i) => (i.product_id ?? i.id) !== productId),
    });
  },
}));
