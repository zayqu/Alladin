import { asList } from "./apiList.js";

/** @param {unknown} raw Laravel paginator or array */
export function paginatedPayload(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.data)) {
    return { items: raw.data, meta: raw };
  }
  const items = asList(raw);
  return {
    items,
    meta: items.length ? { current_page: 1, last_page: 1, total: items.length } : null,
  };
}
