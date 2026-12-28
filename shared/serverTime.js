/**
 * The moment the server means. It writes times in UTC, sometimes without saying so ("2026-12-27 00:06:00"),
 * which browsers would read as local time: hours off, depending on the country.
 */
export function serverDate(value) {
  const text = String(value ?? "").trim().replace(" ", "T");
  return new Date(/^\d{4}-\d\d-\d\dT[\d:.]+$/.test(text) ? `${text}Z` : text);
}
