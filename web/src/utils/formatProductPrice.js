import { useCurrencyStore } from "@/stores/currencyStore.js";
import { exactTzs } from "@shared/settlement.js";
import { convertWithRates, formatWithRates, lineTzs } from "@shared/productPriceMath.js";

export function convertProductAmount(amount, fromCurrencyCode, targetCurrency = null, ratesList = null) {
  const currency =
    targetCurrency ?? useCurrencyStore.getState().getSelectedCurrency();
  const list = ratesList ?? useCurrencyStore.getState().list ?? [];

  return convertWithRates(amount, fromCurrencyCode, currency, list);
}

export function formatProductPrice(amount, fromCurrencyCode, currencyOverride = null, ratesList = null) {
  const currency =
    currencyOverride ?? useCurrencyStore.getState().getSelectedCurrency();
  const list = ratesList ?? useCurrencyStore.getState().list ?? [];
  // Until the currencies are loaded: the shop's own price, with its currency.
  if (!currency) return fromCurrencyCode === "TZS" ? exactTzs(amount) : `${fromCurrencyCode} ${Number(amount).toFixed(2)}`;

  return formatWithRates(amount, fromCurrencyCode, currency, list);
}

export function formatMoneyTzs(amountTzs, currencyOverride = null, ratesList = null) {
  return formatProductPrice(amountTzs, "TZS", currencyOverride, ratesList);
}

/** Price for several pieces, the same as the cart will say. */
export function formatLinePrice(unitAmount, quantity, fromCurrencyCode) {
  const total = lineTzs(unitAmount, quantity, fromCurrencyCode, useCurrencyStore.getState().list ?? []);
  return total == null ? formatProductPrice(Number(unitAmount) * quantity, fromCurrencyCode) : formatMoneyTzs(total);
}
