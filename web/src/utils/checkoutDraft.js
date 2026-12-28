/** Session draft so checkout survives refresh (navigation state alone does not). */
const DRAFT_KEY = "alladin-checkout-draft";
const RECEIPT_KEY = "alladin-order-receipt";
const ATTEMPT_KEY = "alladin-checkout-attempt";

export function saveCheckoutDraft({ couponCode }) {
  try {
    const code = couponCode?.trim?.() ? couponCode.trim().toUpperCase() : null;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ couponCode: code, ts: Date.now() }));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readCheckoutDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

export function clearCheckoutDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

/** Last placed order (guests cannot call getMyOrder). Validated by order id in the URL. */
export function saveOrderReceipt(order) {
  try {
    if (!order?.id) return;
    sessionStorage.setItem(RECEIPT_KEY, JSON.stringify({ orderId: order.id, order }));
  } catch {
    /* ignore */
  }
}

export function readOrderReceipt(expectedOrderId) {
  try {
    const raw = sessionStorage.getItem(RECEIPT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || String(data.orderId) !== String(expectedOrderId)) return null;
    return data.order ?? null;
  } catch {
    return null;
  }
}

/** The order that may still be on its way (shared/checkoutAttempt.js). Kept when the page is closed. */
export function readAttempt() {
  try {
    return JSON.parse(localStorage.getItem(ATTEMPT_KEY));
  } catch {
    return null;
  }
}

export function saveAttempt(attempt) {
  try {
    if (attempt) localStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
    else localStorage.removeItem(ATTEMPT_KEY);
  } catch {
    /* private mode */
  }
}
