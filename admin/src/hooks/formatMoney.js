import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatProductPrice } from "@/utils/formatProductPrice.js";

export function useFormatMoney() {
  const currency = useCurrencyStore((state) => state.getSelectedCurrency());
  const rates = useCurrencyStore((state) => state.list);

  return {
    formatProductPrice: (amount, fromCurrency) => formatProductPrice(amount, fromCurrency, currency, rates),
    formatMoneyTzs: (amount) => formatProductPrice(amount, "TZS", currency, rates),
  };
}
