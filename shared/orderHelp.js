/* What an order page says when it cannot be read, what happens next, and how long the pieces are kept. */
import { proofWaiting } from "./paymentProof.js";
import { serverDate } from "./serverTime.js";
import { OWN_AGENT } from "./shipping.js";

export const ORDER_LOAD = {
  failedTitle: "We can’t load your order right now",
  failedBody: "Your order is safe. Please don’t order again. Check your connection, then try again.",
  stale: "We couldn’t check for news. This is what we knew at",
  missingTitle: "This order is not in your account",
  missingBody: "Maybe you ordered with another account. Look in your orders, or message us with your order number.",
  retry: "Try again",
  orders: "My orders",
};

const day = (date) => serverDate(date).toLocaleDateString(undefined, { day: "numeric", month: "long" });

/** Whether the pieces of an unpaid order are still kept: "kept", "ended", or null when that says nothing. */
export function holdState(order, now = Date.now()) {
  if (!order?.reserved_until || order.order_status !== "pending_payment" || order.payment_status === "paid") return null;
  return serverDate(order.reserved_until).getTime() > now ? "kept" : "ended";
}

export const HOLD = {
  kept: (order) => `We keep these products for you until ${day(order.reserved_until)}.`,
  ended: "We no longer keep these products for you. Please don’t send money before you check.",
  check: "Check if I can still buy them",
  checking: "Checking…",
  again: "Good news: they are still here, and we keep them for you again.",
};

/** The next step of an order, also before its first update. Null when nothing is left to happen. */
export function orderNext(order, quote) {
  const own = order.shipping_by === OWN_AGENT;
  const agent = order.agent_name || "your agent";
  switch (order.order_status) {
    case "pending_payment":
      if (proofWaiting(order)) return "We look for your money in our bank account, then email you.";
      return order.payment_method === "manual_transfer" ? "We confirm your order when your money arrives, and email you." : "Finish the payment. Then we confirm your order.";
    case "awaiting_fulfillment":
      return own ? `We pack your order, then bring it to ${agent}.` : "We pack your order, then send you the shipping price.";
    case "processing":
      if (own) return `We bring your order to ${agent}.`;
      if (Number(order.shipping_fee_tzs) > 0 || quote?.status === "paid") return "We ship your order.";
      if (quote?.status === "offered") return "Accept or refuse the shipping price.";
      if (quote?.status === "accepted") return "Send the shipping money. We ship when it arrives.";
      return "We send you the shipping price.";
    case "shipped":
      return own ? `Your order arrives at ${agent}.` : "Your order arrives. We tell you here when it does.";
    default:
      return null;
  }
}
