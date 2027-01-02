/* What an order page says when it cannot be read, what happens next, and how long the pieces are kept. */
import { proofWaiting } from "./paymentProof.js";
import { serverDate } from "./serverTime.js";
import { exactTzs } from "./settlement.js";
import { OWN_AGENT, agentWords } from "./shipping.js";
import { dateLocale } from "./i18n/translate.js";

export const ORDER_LOAD = {
  failedTitle: "We can’t load your order right now",
  failedBody: "Your order is safe. Please don’t order again. Check your connection, then try again.",
  stale: "We couldn’t check for news. This is what we knew at",
  missingTitle: "This order is not in your account",
  missingBody: "Maybe you ordered with another account. Look in your orders, or message us with your order number.",
  retry: "Try again",
  orders: "My orders",
};

/** A bank transfer came with less than the order costs. */
export const PART_PAID = {
  title: "A part of your money arrived",
  rest: (part) => `${exactTzs(part.received_tzs)} arrived. Please send the rest:`,
  fee: "Sometimes a bank on the way keeps a fee. If you sent the full amount, write to us.",
  next: "Send the rest of the money. Then we confirm your order.",
};

/** Paid, but the pieces were sold to someone else before the money came. */
export const STOCK_REVIEW = {
  title: "We look for the missing pieces",
  body: "Your payment arrived and your money is safe. Some pieces of this order are sold out right now. We check if we can get them and write to you here. Please don’t pay again.",
  refund: "If you would rather have your money back, write to us about this order.",
  next: "We check if we can get the missing pieces, then write to you.",
};

const moment = (date) => serverDate(date).toLocaleString(dateLocale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Whether the pieces of an unpaid order are still kept: "kept", "ended", or null when that says nothing. */
export function holdState(order, now = Date.now()) {
  if (!order?.reserved_until || order.order_status !== "pending_payment" || order.payment_status === "paid") return null;
  return serverDate(order.reserved_until).getTime() > now ? "kept" : "ended";
}

export const HOLD = {
  kept: (order) => `We keep these products for you until ${moment(order.reserved_until)}, your time.`,
  ended: "We no longer keep these products for you. Please don’t send money before you check.",
  check: "Check if I can still buy them",
  checking: "Checking…",
  again: "Good news: they are still here, and we keep them for you again.",
};

/** Milliseconds until the hold of an unpaid order ends, for a page that stays open. Null when there is nothing to wait for. */
export function holdEndsIn(order, now = Date.now()) {
  const left = holdState(order, now) === "kept" ? serverDate(order.reserved_until).getTime() - now + 1000 : null;
  return left !== null && left < 2 ** 31 ? left : null;
}

/** Changes only when something about the payment changed, so a form that is being filled in stays when the order is read again. */
export const paymentKey = (order) => JSON.stringify([order.payment_method, order.payment_status, order.reserved_until, order.payment_proof ?? null, order.part_paid ?? null]);

/** In the list of orders, where "Preparing" does not say that the shipping waits for the customer. Null when it does not. */
export function orderTurn(order) {
  return { offered: "Your turn: accept the shipping price", accepted: "Your turn: pay the shipping" }[order.shipping_quote?.status] ?? null;
}

/** The next step of an order, also before its first update. Null when nothing is left to happen. */
export function orderNext(order, quote) {
  const own = order.shipping_by === OWN_AGENT;
  const agent = agentWords(order);
  if (order.stock_review) return STOCK_REVIEW.next;
  switch (order.order_status) {
    case "pending_payment":
      if (proofWaiting(order)) return "We look for your money in our bank account, then email you.";
      if (holdState(order) === "ended") return "Check first if you can still buy these products.";
      if (order.part_paid) return PART_PAID.next;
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
