import { View } from "react-native";
import { Text } from "../Text";
import { STATUS_LABELS } from "@shared/storefrontLabels.js";

/** Status colours carry meaning only; [text on light, text on dark, tint]. */
const TONES = {
  warning: ["#8a5f0c", "#eaae36", "234, 174, 54"],
  info: ["#456890", "#9db7d5", "111, 143, 181"],
  success: ["#3c7355", "#8fc2a4", "92, 154, 119"],
  danger: ["#a8443e", "#e58e87", "201, 96, 90"],
  neutral: ["#5f5f64", "#a1a1a6", "142, 142, 147"],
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
  const label = STATUS_LABELS[status] ?? status.replace(/_/g, " ");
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
