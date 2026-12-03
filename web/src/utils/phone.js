/** Normalize dial code to +{digits}. */
export function normalizeCountryCode(code) {
  if (!code) return "";
  const digits = String(code).replace(/\D/g, "");
  return digits ? `+${digits}` : String(code).trim();
}

/**
 * Normalize national phone digits for API requests.
 * Strips formatting, leading 0, and duplicate country prefix when pasted into the phone field.
 */
export function normalizeNationalPhone(phone, countryCode) {
  if (!phone) return "";
  let digits = String(phone).replace(/\D/g, "");
  if (!digits) return String(phone).trim();

  const ccDigits = normalizeCountryCode(countryCode).replace(/\D/g, "");
  if (ccDigits && digits.startsWith(ccDigits)) {
    digits = digits.slice(ccDigits.length);
  }

  return digits.replace(/^0+/, "");
}

/** @returns {{ country_code: string, phone: string }} */
export function normalizePhonePair(countryCode, phone) {
  const cc = normalizeCountryCode(countryCode);
  return {
    country_code: cc,
    phone: normalizeNationalPhone(phone, cc),
  };
}
