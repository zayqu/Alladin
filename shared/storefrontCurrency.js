const currenciesByTimeZone = {
  "Africa/Dar_es_Salaam": "TZS",
  "Asia/Shanghai": "CNY",
  "Asia/Chongqing": "CNY",
  "Asia/Chungking": "CNY",
  "Asia/Harbin": "CNY",
  "Asia/Kashgar": "CNY",
  "Asia/Urumqi": "CNY",
  "PRC": "CNY",
};

export function automaticStorefrontCurrency(currencies, configuredDefault, device = Intl.DateTimeFormat().resolvedOptions()) {
  // Some devices use a regional time zone shared with other countries.
  const region = device.locale?.match(/^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})(?:-|$)/i)?.[1].toUpperCase();
  const unknownTimeZone = !device.timeZone || device.timeZone === "UTC";
  const localCode = currenciesByTimeZone[device.timeZone]
    ?? ((device.timeZone === "Africa/Nairobi" || unknownTimeZone) && region === "TZ" ? "TZS" : null)
    ?? (unknownTimeZone && region === "CN" ? "CNY" : null);

  return currencies.find((currency) => currency.code === localCode)
    ?? currencies.find((currency) => currency.code === "USD")
    ?? currencies.find((currency) => currency.id === configuredDefault?.id)
    ?? currencies[0]
    ?? null;
}

export function storefrontCurrencyId(currencies, preferredId, automaticCurrency) {
  return currencies.find((currency) => String(currency.id) === String(preferredId))?.id
    ?? automaticCurrency?.id
    ?? null;
}
