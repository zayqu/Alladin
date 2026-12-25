import React from "react";
import { View } from "react-native";
import { Text } from "../Text";

const ORDER_COLORS = {
  pending: { bg: "#eab30826", text: "#a16207" },
  pending_payment: { bg: "#f59e0b26", text: "#b45309" },
  awaiting_fulfillment: { bg: "#0ea5e926", text: "#0369a1" },
  processing: { bg: "#3b82f626", text: "#1d4ed8" },
  shipped: { bg: "#a855f726", text: "#7e22ce" },
  delivered: { bg: "#22c55e26", text: "#15803d" },
  cancelled: { bg: "#ef444426", text: "#b91c1c" },
};

const PAYMENT_COLORS = {
  unpaid: { bg: "#ef444426", text: "#b91c1c" },
  paid: { bg: "#22c55e26", text: "#15803d" },
  refunded: { bg: "#71717a26", text: "#52525b" },
};

function Badge({ status, map, colors, isDark }) {
  if (!status) return null;
  const label = status.replace(/_/g, " ").toUpperCase();
  const palette = map[status] ?? { bg: isDark ? "#71717a26" : "#71717a18", text: colors.muted };
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        backgroundColor: palette.bg,
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: palette.text }}>{label}</Text>
    </View>
  );
}

export function OrderStatusBadge({ status, colors, isDark }) {
  return <Badge status={status} map={ORDER_COLORS} colors={colors} isDark={isDark} />;
}

export function PaymentStatusBadge({ status, colors, isDark }) {
  return <Badge status={status} map={PAYMENT_COLORS} colors={colors} isDark={isDark} />;
}
