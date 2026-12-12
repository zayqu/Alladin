export function asList(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object" && Array.isArray(value.data)) return value.data;
  return fallback;
}

/** Pagination fields for shop list UIs (null if response is not a Laravel paginator). */
export function paginatorMeta(value) {
  if (value && typeof value === "object" && Array.isArray(value.data) && typeof value.total === "number") {
    return {
      current_page: value.current_page,
      last_page: value.last_page,
      total: value.total,
      from: value.from,
      to: value.to,
    };
  }
  return null;
}
