import AsyncStorage from "@react-native-async-storage/async-storage";

const DRAFT_KEY = "alladin-checkout-draft";
const RECEIPT_KEY = "alladin-order-receipt";
const ATTEMPT_KEY = "alladin-checkout-attempt";

export async function saveCheckoutDraft({ couponCode }) {
  try {
    const code = couponCode?.trim?.() ? couponCode.trim().toUpperCase() : null;
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ couponCode: code, ts: Date.now() }));
  } catch {
    /* ignore */
  }
}

export async function readCheckoutDraft() {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

export async function clearCheckoutDraft() {
  try {
    await AsyncStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

/** Last placed order (guests cannot call getMyOrder). Validated by order id. */
export async function saveOrderReceipt(order) {
  try {
    if (!order?.id) return;
    await AsyncStorage.setItem(RECEIPT_KEY, JSON.stringify({ orderId: order.id, order }));
  } catch {
    /* ignore */
  }
}

export async function readOrderReceipt(expectedOrderId) {
  try {
    const raw = await AsyncStorage.getItem(RECEIPT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || String(data.orderId) !== String(expectedOrderId)) return null;
    return data.order ?? null;
  } catch {
    return null;
  }
}

/** The order that may still be on its way (shared/checkoutAttempt.js). Kept when the app is closed. */
export async function readAttempt() {
  try {
    return JSON.parse(await AsyncStorage.getItem(ATTEMPT_KEY));
  } catch {
    return null;
  }
}

export async function saveAttempt(attempt) {
  try {
    if (attempt) await AsyncStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
    else await AsyncStorage.removeItem(ATTEMPT_KEY);
  } catch {
    /* the server still refuses to sell the same pieces twice */
  }
}
