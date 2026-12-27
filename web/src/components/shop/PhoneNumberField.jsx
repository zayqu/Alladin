import { COUNTRY_CODES, countrySelectShortLabel } from "@shared/countryCodes.js";

export default function PhoneNumberField({
  id,
  countryId,
  onCountryIdChange,
  phone,
  onPhoneChange,
  required = true,
  invalid = false,
  placeholder = "712 345 678",
}) {
  return (
    <div className="auth-phone-row">
      <select
        value={countryId}
        onChange={(e) => onCountryIdChange(e.target.value)}
        className="store-select auth-phone-country"
        aria-label="Country code"
      >
        {COUNTRY_CODES.map((c) => (
          <option key={c.id} value={c.id} title={`${c.name} (${c.code})`}>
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
