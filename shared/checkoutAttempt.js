/**
 * One press on "Place order" is one order. The key goes along with the order; when the answer gets lost and the
 * customer presses again, the server finds the first order instead of making a second one.
 */
const DAY = 86_400_000;

/** What is being bought, by whom. Another basket is another decision. */
export const basketOf = ({ userId, items, quote, coupon }) =>
  JSON.stringify([userId ?? null, quote ?? null, (coupon ?? "").trim().toUpperCase(), items.map((i) => [i.product_id ?? null, i.color ?? "", Number(i.quantity)]).sort()]);

/** The key still waiting for an answer about this basket, or a new one. */
export function checkoutAttempt(saved, basket, now = Date.now()) {
  if (saved?.key && saved.basket === basket && now - saved.at < DAY) return saved;
  return { key: `${now.toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`, basket, at: now };
}

/** What is on the screen now. The server orders exactly this, or says what changed. */
export const reviewedBasket = (items, totalTzs) => ({
  reviewed: items.map((i) => ({ product_id: i.product_id, color: i.color ?? "", quantity: Number(i.quantity), price_tzs: i.price_tzs })),
  reviewed_total_tzs: totalTzs,
});

export const NO_ANSWER = "We lost the connection and don’t know if your order arrived. Press the button again: it will not be ordered twice.";
export const ALREADY_PLACED = "Your order had already arrived. Here it is. Check the address, and write to us if something is wrong.";
