export function parseShippingQuote(value) {
  const input = String(value).trim();
  if (!input) return 0;

  let normalized = input;
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(input)) {
    normalized = input.replaceAll(",", "");
  } else if (/^\d+,\d{1,2}$/.test(input)) {
    normalized = input.replace(",", ".");
  }

  if (!/^\d{1,13}(\.\d{1,2})?$/.test(normalized)) return null;
  return Number(normalized);
}
