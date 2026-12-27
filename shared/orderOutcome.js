import { PROOF, proofWaiting } from "./paymentProof.js";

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
  if (payment === "paid") {
    return { kind: "paid", title: "Order confirmed", body: "We’ve received your payment and will keep you updated until delivery.", step: "Payment received" };
  }
  if (proofWaiting(order)) {
    return { kind: "pending", title: PROOF.sentTitle, body: "We look for the money in our bank account, then email you.", step: "We check your payment" };
  }
  if (payment === "failed") {
    return { kind: "pending", title: "The payment did not go through", body: "Your order is saved. Try again, or choose another way to pay.", step: "Payment did not go through" };
  }
  return { kind: "pending", title: "Order placed", body: "Your order is saved. Complete payment to confirm it.", step: "Waiting for your payment" };
}
