import { View } from "react-native";
import { Text } from "../Text";

/** Status colours carry meaning only; [text on light, text on dark, tint]. */
const TONES = {
  warning: ["#92400e", "#fbbf24", "245, 158, 11"],
  info: ["#1d4ed8", "#93c5fd", "59, 130, 246"],
  success: ["#15803d", "#4ade80", "34, 197, 94"],
  danger: ["#b91c1c", "#f87171", "239, 68, 68"],
  neutral: ["#525252", "#a3a3a3", "115, 115, 115"],
};

const ORDER = {
  pending: "warning",
  pending_payment: "warning",
  awaiting_fulfillment: "info",
  processing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
};
const PAYMENT = { unpaid: "warning", pending: "warning", paid: "success", failed: "danger", refunded: "neutral" };

function Badge({ status, tone = "neutral", isDark }) {
  if (!status) return null;
  const label = status.replace(/_/g, " ");
  const [light, dark, tint] = TONES[tone];
  return (
    <View style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: `rgba(${tint}, ${isDark ? 0.2 : 0.12})` }}>
      <Text style={{ fontSize: 12, fontWeight: "600", color: isDark ? dark : light }}>{label.charAt(0).toUpperCase() + label.slice(1)}</Text>
    </View>
  );
}

export function OrderStatusBadge({ status, isDark }) {
  return <Badge status={status} tone={ORDER[status]} isDark={isDark} />;
}

export function PaymentStatusBadge({ status, isDark }) {
  return <Badge status={status} tone={PAYMENT[status]} isDark={isDark} />;
}
