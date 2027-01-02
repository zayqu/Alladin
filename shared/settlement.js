/** Orders are kept and paid in shillings (TZS); anything else on screen is only an estimate. Whole shillings, rounded up as the payment company charges. */
export function exactTzs(amount) {
  return `TZS ${Math.ceil(Number(amount) || 0).toLocaleString("en-US")}`;
}

/** What the customer is really charged with this payment method, when prices are shown in another currency. */
export function chargeNote(method, totalTzs, displayCode) {
  if (method === "paypal") return displayCode === "USD" ? "" : "PayPal charges in US dollars and shows the exact amount before you pay.";
  return !displayCode || displayCode === "TZS" ? "" : `You pay ${exactTzs(totalTzs)}. The amount in ${displayCode} is an estimate.`;
}

/** What a customer copies into the app of their bank. */
export const COPY = { button: "Copy", done: "Copied", failed: "Hold your finger on the text to copy it.", amount: "Copy the amount", account: "Copy the account number", reference: "Copy the reference" };

/** Only digits: many bank apps refuse letters and commas. */
export const copyAmount = (amount) => String(Math.ceil(Number(amount) || 0));

/** The account number in the bank details, when it is certain which one it is. Otherwise null, and the customer reads the text. */
export function accountNumber(instructions) {
  const found = String(instructions ?? "").split(/\n/)
    .filter((line) => /\b(account|acct|a\/c|akaunti)\b/i.test(line))
    .flatMap((line) => line.match(/\d[\d -]{4,}\d/g) ?? [])
    .map((digits) => digits.replace(/\D/g, ""))
    .filter((digits) => digits.length >= 6);
  return new Set(found).size === 1 ? found[0] : null;
}

/** For somebody who sees prices in another currency. The bank account is in shillings. */
export const FOREIGN_PAYER = "Our bank account is in shillings, so exactly the TZS amount must arrive. If your bank cannot send shillings, write to us before you pay.";
