import { COUNTRY_CODES, countrySelectShortLabel } from "@shared/countryCodes.js";
import { countryName } from "@shared/i18n/translate.js";

export default function PhoneNumberField({
  id,
  countryId,
  onCountryIdChange,
  phone,
  onPhoneChange,
  required = true,
  invalid = false,
  placeholder = "Phone number",
}) {
  return (
    <div className="auth-phone-row">
      <select
        value={countryId}
        onChange={(e) => onCountryIdChange(e.target.value)}
        className="store-select auth-phone-country"
        aria-label="Country code"
        required={required}
      >
        {countryId ? null : <option value="">Code</option>}
        {COUNTRY_CODES.map((c) => (
          <option key={c.id} value={c.id} title={`${countryName(c.name)} (${c.code})`}>
            {countrySelectShortLabel(c)}
          </option>
        ))}
      </select>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value.replace(/[^\d\s\-()+]/g, ""))}
        placeholder={placeholder}
        required={required}
        className="store-input auth-phone-input"
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}
