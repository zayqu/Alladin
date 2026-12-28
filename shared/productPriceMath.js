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

/**
 * What several pieces cost, in shillings: one piece in whole shillings, times the quantity. The same rule as the
 * server (CartPrice). Another currency is an estimate made from this, rounded once at the end.
 */
export function lineTzs(unitAmount, quantity, fromCurrencyCode, ratesList) {
  const unit = convertWithRates(unitAmount, fromCurrencyCode, { code: "TZS" }, ratesList);
  return unit == null ? null : Math.round(Number(unit.toPrecision(15))) * quantity;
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

/**
 * A price range the customer typed, shown in the currency on screen. The range itself stays in the currency
 * it was typed in (`code`), so changing the currency never changes the budget.
 * @param {{min?: string, max?: string, code?: string}} range
 */
export function priceRangeIn(range, targetCurrency, ratesList) {
  const from = range.code || targetCurrency?.code;
  if (!targetCurrency || !from || from === targetCurrency.code) return { min: range.min ?? "", max: range.max ?? "", code: from ?? "" };
  const show = (amount) => {
    const value = amount ? convertWithRates(amount, from, targetCurrency, ratesList) : null;
    return value == null ? "" : String(Number(value.toFixed(Number(targetCurrency.decimal_places ?? 2))));
  };
  const shown = { min: show(range.min), max: show(range.max), code: targetCurrency.code };
  // Without a rate, keep what was typed and say in which currency.
  return (range.min && !shown.min) || (range.max && !shown.max) ? { min: range.min ?? "", max: range.max ?? "", code: from } : shown;
}

/** What to keep from two price fields: only real amounts, the lower one first. */
export function cleanPriceRange(min, max) {
  const [low, high] = [min, max].map((v) => (Number(v) > 0 ? String(v) : ""));
  return low && high && Number(low) > Number(high) ? { min: high, max: low } : { min: low, max: high };
}
