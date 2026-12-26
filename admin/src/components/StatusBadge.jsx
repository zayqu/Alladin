import { statusText } from "@/utils/statusText.js";

const TONES = {
  good: ["paid", "completed", "delivered", "active", "approved", "received", "sent"],
  wait: ["pending", "unpaid", "pending_payment", "awaiting_fulfillment", "requires_action", "partial", "scheduled"],
  move: ["processing", "shipped", "ordered"],
  stop: ["cancelled", "failed", "rejected", "refunded"],
};

/** Status of an order, payment, product or return, in the same words and colours on every page. */
export default function StatusBadge({ status, className = "" }) {
  if (!status) return null;
  const tone = Object.keys(TONES).find((t) => TONES[t].includes(status));
  return <span className={`admin-badge ${tone ? `is-${tone}` : ""} ${className}`}>{statusText(status)}</span>;
}
