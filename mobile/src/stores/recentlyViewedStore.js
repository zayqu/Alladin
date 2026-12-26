import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

const MAX_ITEMS = 12;

export function productSnapshot(product) {
  if (!product?.id) return null;
  return {
    id: product.id,
    slug: product.slug ?? null,
    name: product.name,
    price: product.price,
    currency_code: product.currency_code,
    price_tzs: product.price_tzs,
    primary_image: product.primary_image ?? null,
    stock_quantity: product.stock_quantity,
    minimum_order_quantity: product.minimum_order_quantity,
    category_name: product.category_name ?? null,
    brand_name: product.brand_name ?? null,
  };
}

export const useRecentlyViewedStore = create(
  persist(
    (set, get) => ({
      items: [],

      trackView: (product) => {
        const snap = productSnapshot(product);
        if (!snap) return;
        set({
          items: [snap, ...get().items.filter((i) => i.id !== snap.id)].slice(0, MAX_ITEMS),
        });
      },

      /** The shop no longer sells this. */
      forget: (idOrSlug) =>
        set({ items: get().items.filter((i) => ![String(i.id), i.slug].includes(String(idOrSlug))) }),
    }),
    {
      name: "alladin-recently-viewed",
      // Version 1: products saved before this had no photo.
      version: 1,
      migrate: () => ({ items: [] }),
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
