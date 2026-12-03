/**
 * Laravel-style error payload: { error, message, errors: { field: [msg] } }
 */
export function formatApiErrorMessage(err, fallback = "Request failed") {
  const d = err?.response?.data;
  if (d?.errors && typeof d.errors === "object") {
    const first = Object.values(d.errors).flat()[0];
    if (typeof first === "string" && first) return first;
  }
  if (typeof d?.message === "string" && d.message) return d.message;
  if (typeof d?.error === "string" && d.error) return d.error;
  return fallback;
}
