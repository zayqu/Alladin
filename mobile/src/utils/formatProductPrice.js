import { useCurrencyStore } from "../stores/currencyStore.js";
import { convertWithRates, formatWithRates } from "@shared/productPriceMath.js";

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
  return formatProductPrice(amountTzs, "TZS", currencyOverride, ratesList);
}
