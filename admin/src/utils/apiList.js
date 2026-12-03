/**
 * Normalize Laravel paginator JSON or a plain array from API responses into a JS array.
 */
export function asList(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object" && Array.isArray(value.data)) return value.data;
  return [];
}
