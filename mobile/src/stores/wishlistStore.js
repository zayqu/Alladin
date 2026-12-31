import { create } from "zustand";
import http from "../api/http";
import { connectionProblem } from "@shared/connection.js";

export function selectWishlistCount(state) {
  return state.items.length;
}

export const useWishlistStore = create((set, get) => ({
  items: [],
  loading: false,
  failed: false,

  fetchWishlist: async ({ silent } = {}) => {
    if (!silent) set({ loading: true });
    try {
      const { data } = await http.get("/v1/customer/getWishlist");
      set({ items: data.items ?? data.wishlist ?? [], failed: false });
    } catch (error) {
      // A failed connection is not an empty wishlist: keep what is showing.
      set({ failed: connectionProblem(error) });
    } finally {
      if (!silent) set({ loading: false });
    }
  },

  clearWishlist: () => set({ items: [], failed: false }),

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
