import { useMemo } from "react";
import { useCurrencyStore } from "../stores/currencyStore";
import { convertWithRates } from "@shared/productPriceMath.js";
import { formatMoney } from "../utils/formatMoney";

/** Returns a stable formatter bound to the currently selected currency. */
export function useFormatMoney() {
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const list = useCurrencyStore((s) => s.list);
  const defaultCurrency = useCurrencyStore((s) => s.defaultCurrency);

  return useMemo(() => {
    const currency = list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
    return (amount) => {
      const converted = convertWithRates(amount, "TZS", currency, list);
      return converted === null ? formatMoney(amount, { code: "TZS" }) : formatMoney(converted, currency);
    };
  }, [selectedCurrencyId, list, defaultCurrency]);
}
