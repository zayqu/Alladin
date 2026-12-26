import { ADMIN_STATUS_LABELS } from "@shared/storefrontLabels.js";

/** "pending_payment" as words for people. */
export function statusText(status) {
  const words = String(status ?? "").replace(/_/g, " ");
  return ADMIN_STATUS_LABELS[status] ?? words.charAt(0).toUpperCase() + words.slice(1);
}
