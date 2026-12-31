import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import http from "../api/http";
import { useToastStore } from "./toastStore";
import { isCartLine } from "@shared/productColors.js";
import { connectionProblem } from "@shared/connection.js";

const GUEST_TOKEN_KEY = "alladin-mobile-guest";

/** Serialize add-to-cart so rapid taps cannot race the API. */
let addQueue = Promise.resolve();
/** Goes up with every cart request, so a late answer cannot put an older cart back over a newer one. */
let latest = 0;

/** Total units in cart (sum of line quantities). Coerce strings — API returns numeric strings. */
export function selectCartItemCount(state) {
  return state.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
}

async function persistGuestToken(token) {
  if (!token) return;
  await AsyncStorage.setItem(GUEST_TOKEN_KEY, token);
}

async function readGuestToken() {
  let t = await AsyncStorage.getItem(GUEST_TOKEN_KEY);
  if (!t) {
    t = `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    await persistGuestToken(t);
  }
  return t;
}

async function resolveGuestToken(get) {
  const fromStore = get().guestToken;
  if (fromStore) {
    await persistGuestToken(fromStore);
    return fromStore;
  }
  return readGuestToken();
}

function applyCartPayload(set, data, guestToken) {
  const token = data.guest_token ?? guestToken;
  void persistGuestToken(token);
  set({
    cart: data.cart ?? null,
    items: Array.isArray(data.items) ? data.items : [],
    ...(data.combined ? { combined: true } : data.items?.length ? {} : { combined: false }),
    guestToken: token,
    failed: false,
  });
}

function optimisticAddItems(items, productId, quantity, color) {
  const qty = Number(quantity) || 1;
  const idx = items.findIndex((i) => isCartLine(i, productId, color));
  if (idx >= 0) {
    return items.map((i, n) =>
      n === idx ? { ...i, quantity: (Number(i.quantity) || 0) + qty } : i
    );
  }
  return [
    ...items,
    {
      id: `pending-${productId}-${color ?? ""}`,
      product_id: productId,
      color: color ?? "",
      quantity: qty,
      price_tzs: 0,
      product_name: "",
    },
  ];
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      cart: null,
      items: [],
      guestToken: null,
      /** What was chosen before signing in has just joined an older cart. */
      combined: false,
      /** Full reload (e.g. screen mount, currency change) */
      loading: false,
      /** Pull-to-refresh on cart list only */
      refreshing: false,
      /** The last load failed, so an empty list may not mean an empty cart. */
      failed: false,

      getGuestToken: () => resolveGuestToken(get),

      /**
       * @param {number|string|null|undefined} currencyId
       * @param {{ pullOnly?: boolean, silent?: boolean }} [options]
       */
      refresh: async (currencyId, options = {}) => {
        const { pullOnly = false, silent = false } = options;
        if (!silent) {
          if (pullOnly) set({ refreshing: true });
          else set({ loading: true });
        }
        const mine = ++latest;
        try {
          const guest = await resolveGuestToken(get);
          const headers = { "X-Guest-Token": guest };
          const { data } = await http.post("/v1/getCart", { currency_id: currencyId ?? undefined }, { headers });
          if (mine === latest) applyCartPayload(set, data, guest);
          else if (data.combined) set({ combined: true });
          return true;
        } catch (error) {
          // Keep existing cart snapshot on failure.
          if (mine === latest) set({ failed: connectionProblem(error) });
          return false;
        } finally {
          if (!silent) {
            set({ loading: false, refreshing: false });
          }
        }
      },

      addItem: async (productId, quantity, currencyId, color) => {
        const run = async () => {
          latest += 1;
          const guest = await resolveGuestToken(get);
          const headers = { "X-Guest-Token": guest };
          const snapshot = { items: get().items, cart: get().cart };

          set({ items: optimisticAddItems(snapshot.items, productId, quantity, color) });

          try {
            const { data } = await http.post(
              "/v1/addCartItem",
              { product_id: productId, color: color || undefined, quantity, currency_id: currencyId ?? undefined },
              { headers }
            );
            latest += 1;
            applyCartPayload(set, data, guest);
            return true;
          } catch (e) {
            set({ items: snapshot.items, cart: snapshot.cart });
            useToastStore.getState().show(e?.response?.data?.error ?? "Couldn’t add to cart");
            return false;
          }
        };

        addQueue = addQueue.then(run, run);
        return addQueue;
      },

      fetchCart: async (currencyId, options) => get().refresh(currencyId, options),

      updateItem: async (cartItemId, quantity) => {
        latest += 1;
        const guest = await resolveGuestToken(get);
        const headers = { "X-Guest-Token": guest };
        const snapshot = { items: get().items, cart: get().cart };

        const optimisticItems =
          quantity <= 0
            ? snapshot.items.filter((i) => i.id !== cartItemId)
            : snapshot.items.map((i) => (i.id === cartItemId ? { ...i, quantity } : i));

        set({ items: optimisticItems, combined: false });

        try {
          const { data } = await http.post(
            "/v1/updateCartItem",
            { cart_item_id: cartItemId, quantity },
            { headers }
          );
          latest += 1;
          applyCartPayload(set, data, guest);
        } catch {
          set({ items: snapshot.items, cart: snapshot.cart });
          useToastStore.getState().show("Couldn’t update cart");
        }
      },

      removeItem: (cartItemId) => get().updateItem(cartItemId, 0),

      clearCart: async () => {
        await AsyncStorage.removeItem(GUEST_TOKEN_KEY);
        set({ cart: null, items: [], guestToken: null, combined: false, failed: false });
      },
    }),
    {
      name: "alladin-mobile-cart",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ guestToken: state.guestToken }),
      onRehydrateStorage: () => (state) => {
        if (state?.guestToken) void persistGuestToken(state.guestToken);
      },
    }
  )
);
