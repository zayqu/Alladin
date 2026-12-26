/** What "Buy now" takes to checkout. Kept for this tab, so signing in or refreshing does not lose it. */
const KEY = "alladin-buy-now";

/** @param {{items: {product_id: number, color?: string, quantity: number}[], from: string}} choice `from` is the product page */
export function saveBuyNow(choice) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(choice));
    return true;
  } catch {
    return false;
  }
}

export function readBuyNow() {
  try {
    const choice = JSON.parse(sessionStorage.getItem(KEY));
    return Array.isArray(choice?.items) && choice.items.length > 0 ? choice : null;
  } catch {
    return null;
  }
}

export function clearBuyNow() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}
