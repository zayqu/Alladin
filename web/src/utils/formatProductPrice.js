import { useCurrencyStore } from "@/stores/currencyStore.js";
import { exactTzs } from "@shared/settlement.js";
import { convertWithRates, formatWithRates, lineAmount } from "@shared/productPriceMath.js";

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

  return formatWithRates(amount, fromCurrencyCode, currency, list);
}

export function formatMoneyTzs(amountTzs, currencyOverride = null, ratesList = null) {
  // Before the currencies are loaded, an amount in shillings must still say so.
  if (!currencyOverride && !useCurrencyStore.getState().getSelectedCurrency()) return exactTzs(amountTzs);
  return formatProductPrice(amountTzs, "TZS", currencyOverride, ratesList);
}

/** Price for several pieces: exactly the shown price of one, times the quantity. */
export function formatLinePrice(unitAmount, quantity, fromCurrencyCode) {
  const { getSelectedCurrency, list } = useCurrencyStore.getState();
  const currency = getSelectedCurrency();
  const total = lineAmount(unitAmount, quantity, fromCurrencyCode, currency, list ?? []);
  return total == null ? formatProductPrice(Number(unitAmount) * quantity, fromCurrencyCode) : formatProductPrice(total, currency?.code ?? "TZS");
}
