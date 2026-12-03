import { useMemo } from "react";
import { useCurrencyStore } from "../stores/currencyStore";
import { formatMoney } from "../utils/formatMoney";

/** Returns a stable formatter bound to the currently selected currency. */
export function useFormatMoney() {
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const list = useCurrencyStore((s) => s.list);
  const defaultCurrency = useCurrencyStore((s) => s.defaultCurrency);

  return useMemo(() => {
    const currency = list.find((c) => c.id === selectedCurrencyId) ?? defaultCurrency ?? list[0] ?? null;
    return (amount) => formatMoney(amount, currency);
  }, [selectedCurrencyId, list, defaultCurrency]);
}
