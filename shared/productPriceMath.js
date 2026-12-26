/**
 * Pure currency conversion (TZS hub). No store / UI dependencies.
 */
export function convertWithRates(amount, fromCurrencyCode, targetCurrency, ratesList) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return null;

  const fromCode = String(fromCurrencyCode ?? "TZS").toUpperCase();
  const toCode = String(targetCurrency?.code ?? "TZS").toUpperCase();
  const list = ratesList ?? [];

  const rateFor = (code) => {
    if (code === "TZS") return 1;
    const row = list.find((c) => String(c.code).toUpperCase() === code);
    const rate = Number(row?.rate_to_tzs);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  };

  const fromRate = rateFor(fromCode);
  const toRate = rateFor(toCode);
  if (fromRate == null || toRate == null) return null;

  return (value * fromRate) / toRate;
}

/** The price of one piece as the customer sees it, times the quantity: the same rule as the server (CartPrice). */
export function lineAmount(unitAmount, quantity, fromCurrencyCode, targetCurrency, ratesList) {
  const unit = convertWithRates(unitAmount, fromCurrencyCode, targetCurrency, ratesList);
  if (unit == null) return null;
  return Number(unit.toFixed(Number(targetCurrency?.decimal_places ?? 2))) * quantity;
}

export function formatWithRates(amount, fromCurrencyCode, targetCurrency, ratesList) {
  const converted = convertWithRates(amount, fromCurrencyCode, targetCurrency, ratesList);
  if (converted == null) {
    const raw = Number(amount);
    if (!Number.isFinite(raw)) return "—";
    return `${fromCurrencyCode ?? "TZS"}\u00a0${raw.toLocaleString()}`;
  }

  const decimals = Number(targetCurrency?.decimal_places ?? 2);
  const formatted = converted.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const symbol = targetCurrency?.symbol ?? "";

  return `${symbol}${symbol.length ? "\u00a0" : ""}${formatted}`;
}
