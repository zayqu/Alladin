import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http.js";
import toast from "react-hot-toast";
import { isCartLine } from "@shared/productColors.js";

const GUEST_TOKEN_KEY = "alladin-guest-token";

let _guestTokenCache = null;
/** Serialize add-to-cart so rapid clicks cannot race the API. */
let addQueue = Promise.resolve();
/** Goes up with every cart request, so a late answer cannot put an older cart back over a newer one. */
let latest = 0;

/** Use with `useCartStore(selectCartItemCount)` so UI re-renders when line items change. */
export function selectCartItemCount(state) {
  return state.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
}

function persistGuestToken(token) {
  if (!token) return;
  _guestTokenCache = token;
  try {
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  } catch {
    /* private mode */
  }
}

function readGuestToken() {
  if (_guestTokenCache) return _guestTokenCache;
  try {
    const stored = localStorage.getItem(GUEST_TOKEN_KEY);
    if (stored) {
      _guestTokenCache = stored;
      return stored;
    }
  } catch {
    /* ignore */
  }
  const token =
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2);
  persistGuestToken(token);
  return token;
}

function resolveGuestToken(get) {
  const fromStore = get().guestToken;
  if (fromStore) {
    persistGuestToken(fromStore);
    return fromStore;
  }
  return readGuestToken();
}

function applyCartPayload(set, data, guestToken) {
  const token = data.guest_token ?? guestToken;
  persistGuestToken(token);
  set({
    cart: data.cart ?? null,
    items: Array.isArray(data.items) ? data.items : [],
    guestToken: token,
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
      loading: false,

      getGuestToken: () => resolveGuestToken(get),

      fetchCart: async (currencyId, options = {}) => {
        const { silent = false } = options;
        if (!silent) set({ loading: true });
        const mine = ++latest;
        try {
          const guestToken = resolveGuestToken(get);
          const { data } = await api.post(
            "/api/v1/getCart",
            { currency_id: currencyId ?? undefined },
            { headers: { "X-Guest-Token": guestToken } }
          );
          if (mine === latest) applyCartPayload(set, data, guestToken);
          return true;
        } catch {
          /* keep snapshot */
          return false;
        } finally {
          if (!silent) set({ loading: false });
        }
      },

      addItem: async (productId, quantity = 1, currencyId, color) => {
        const run = async () => {
          latest += 1;
          const guestToken = resolveGuestToken(get);
          const snapshot = { items: get().items, cart: get().cart };

          set({ items: optimisticAddItems(snapshot.items, productId, quantity, color) });

          try {
            const { data } = await api.post(
              "/api/v1/addCartItem",
              {
                product_id: productId,
                color: color || undefined,
                quantity,
                currency_id: currencyId ?? undefined,
              },
              { headers: { "X-Guest-Token": guestToken } }
            );
            latest += 1;
            applyCartPayload(set, data, guestToken);
            toast.success("Added to cart", { id: "cart-add" });
            return true;
          } catch (e) {
            set({ items: snapshot.items, cart: snapshot.cart });
            toast.error(e?.response?.data?.error ?? "Failed to add to cart", { id: "cart-add" });
            return false;
          }
        };

        addQueue = addQueue.then(run, run);
        return addQueue;
      },

      /** Buy now: make sure the cart holds this many, without adding again when it already does. */
      ensureItem: async (productId, quantity, currencyId, color) => {
        const inCart = Number(get().items.find((i) => isCartLine(i, productId, color))?.quantity) || 0;
        return inCart >= quantity || get().addItem(productId, quantity - inCart, currencyId, color);
      },

      updateItem: async (cartItemId, quantity) => {
        latest += 1;
        const guestToken = resolveGuestToken(get);
        const snapshot = { items: get().items, cart: get().cart };

        const optimisticItems =
          quantity <= 0
            ? snapshot.items.filter((i) => i.id !== cartItemId)
            : snapshot.items.map((i) => (i.id === cartItemId ? { ...i, quantity } : i));

        set({ items: optimisticItems });

        try {
          const { data } = await api.post(
            "/api/v1/updateCartItem",
            { cart_item_id: cartItemId, quantity },
            { headers: { "X-Guest-Token": guestToken } }
          );
          latest += 1;
          applyCartPayload(set, data, guestToken);
        } catch {
          set({ items: snapshot.items, cart: snapshot.cart });
          toast.error("Failed to update cart");
        }
      },

      removeItem: (cartItemId) => get().updateItem(cartItemId, 0),

      clearCart: () => {
        _guestTokenCache = null;
        try {
          localStorage.removeItem(GUEST_TOKEN_KEY);
        } catch {
          /* ignore */
        }
        set({ cart: null, items: [], guestToken: null });
      },
    }),
    {
      name: "alladin-web-cart",
      partialize: (state) => ({ guestToken: state.guestToken }),
      onRehydrateStorage: () => (state) => {
        if (state?.guestToken) persistGuestToken(state.guestToken);
      },
    }
  )
);
