// Windows reports Nairobi for all of East Africa, Tanzania included, usually with an English (US) language setting.
// So there the country comes from the language setting, and is Tanzania when that names no country of the region.
const nairobiCountries = { KE: "KES", UG: "UGX", ET: "ETB", SO: "SOS", DJ: "DJF", ER: "ERN", KM: "KMF", MG: "MGA", YT: "EUR", TZ: "TZS" };

const deviceRegion = (device) => device.locale?.match(/^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})(?:-|$)/i)?.[1].toUpperCase();

/** The visitor's country, from what the server knows about the device time zone. */
export function storefrontCountry(local, device = Intl.DateTimeFormat().resolvedOptions()) {
  const region = deviceRegion(device);
  if (device.timeZone === "Africa/Nairobi") return nairobiCountries[region] ? region : "TZ";
  return local?.country ?? region ?? null;
}

/** The currency of the visitor's country when the store offers it, or else dollars. */
export function automaticStorefrontCurrency(currencies, configuredDefault, local, device = Intl.DateTimeFormat().resolvedOptions()) {
  const localCode = device.timeZone === "Africa/Nairobi" ? nairobiCountries[storefrontCountry(local, device)] : local?.currency;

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
