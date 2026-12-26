/** Orders are kept and paid in Tanzanian shillings; anything else on screen is only an estimate. Whole shillings, rounded up as the payment company charges. */
export function exactTzs(amount) {
  return `TZS ${Math.ceil(Number(amount) || 0).toLocaleString("en-US")}`;
}

/** What the customer is really charged with this payment method, when prices are shown in another currency. */
export function chargeNote(method, totalTzs, displayCode) {
  if (method === "paypal") return displayCode === "USD" ? "" : "PayPal charges in US dollars and shows the exact amount before you pay.";
  return !displayCode || displayCode === "TZS" ? "" : `You pay ${exactTzs(totalTzs)}. The amount in ${displayCode} is an estimate.`;
}
