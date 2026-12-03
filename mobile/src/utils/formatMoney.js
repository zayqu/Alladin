/**
 * Format a numeric API amount using the selected storefront currency.
 * API fields are often named *_tzs but may reflect the selected currency when requested.
 */
export function formatMoney(amount, currency) {
  const v = Number(amount);
  if (!Number.isFinite(v)) return "—";

  const code = (currency?.code ?? "TZS").toString().trim().toUpperCase();
  const decimals =
    typeof currency?.decimal_places === "number" && Number.isFinite(currency.decimal_places)
      ? Math.max(0, Math.min(8, currency.decimal_places))
      : undefined;

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      ...(decimals !== undefined ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals } : {}),
    }).format(v);
  } catch {
    const formatted = new Intl.NumberFormat("en-TZ", {
      ...(decimals !== undefined ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals } : {}),
    }).format(v);
    const sym = currency?.symbol?.trim();
    if (sym) return `${sym}${formatted}`;
    return `${formatted} ${code}`;
  }
}
