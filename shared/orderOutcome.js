import { PART_PAID, STOCK_REVIEW, holdState } from "./orderHelp.js";
import { PROOF, proofWaiting } from "./paymentProof.js";
import { packingSteps } from "./shipping.js";

/**
 * What an order's confirmation page may say. It only speaks of a payment that the server has confirmed.
 * `checked` is false when the order could not be read from the server and only the copy kept on the device is shown.
 */
export function orderOutcome(order, checked = true) {
  const { order_status: status, payment_status: payment } = order ?? {};
  if (!checked) {
    return { kind: "unknown", title: "Order saved", body: "We could not check the payment right now. Do not pay again. Check once more in a moment.", step: "Payment not checked yet" };
  }
  if (payment === "refunded" || status === "refunded") {
    return { kind: "refunded", title: "Order refunded", body: "This order was refunded. The money can take some days to reach you.", step: "Refunded" };
  }
  if (status === "cancelled") {
    return payment === "paid"
      ? { kind: "cancelled", title: "Order cancelled", body: "This order was cancelled after payment. Message us about your money.", step: "Cancelled" }
      : { kind: "cancelled", title: "Order cancelled", body: "Nothing to pay. If you already sent money, message us with your order number.", step: "Cancelled" };
  }
  if (payment === "paid" && order.stock_review) {
    return { kind: "review", title: "Payment received", body: `${STOCK_REVIEW.body} ${STOCK_REVIEW.refund}`, step: "Payment received" };
  }
  if (payment === "paid") {
    return { kind: "paid", title: "Order confirmed", body: "We’ve received your payment and will keep you updated until delivery.", step: "Payment received" };
  }
  if (proofWaiting(order)) {
    return { kind: "pending", title: PROOF.sentTitle, body: "We look for the money in our bank account, then email you.", step: "We check your payment" };
  }
  if (holdState(order) === "ended") {
    return { kind: "ended", title: "Check before you pay", body: "Your order is saved, but the products may be sold to someone else by now.", step: "Not paid" };
  }
  if (order.part_paid) {
    return { kind: "pending", title: PART_PAID.title, body: PART_PAID.next, step: PART_PAID.title };
  }
  if (payment === "failed") {
    return { kind: "pending", title: "The payment did not go through", body: "Your order is saved. Try again, or choose another way to pay.", step: "Payment did not go through" };
  }
  return { kind: "pending", title: "Order placed", body: "Your order is saved. Complete payment to confirm it.", step: "Waiting for your payment" };
}

/** "What happens next". Empty while we do not know the payment, and when the pieces are no longer kept: then nobody may be told to pay. */
export function outcomeSteps(order, outcome) {
  if (outcome.kind !== "pending" && outcome.kind !== "paid") return [];
  const pay = outcome.kind === "paid" ? []
    : proofWaiting(order) ? ["We look for your money in our bank account, then email you."]
    : order.part_paid ? [PART_PAID.next]
    : /transfer/.test(order.payment_method ?? "") ? ["Send the payment to our bank account, with your order number as the reference.", "We confirm your order when the money arrives, and email you."]
    : ["Finish the payment. We confirm your order as soon as it arrives."];
  return [...pay, ...packingSteps(order)];
}
