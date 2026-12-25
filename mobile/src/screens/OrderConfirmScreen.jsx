import React from "react";
import { ActivityIndicator, AppState, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";
import { useCartStore } from "../stores/cartStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { readOrderReceipt } from "../utils/checkoutDraft";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, outlineButtonStyle, outlineButtonTextStyle, screenTitleStyle, sectionTitleStyle } from "../theme/ui";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { SummaryRow } from "../components/shop/Rows";
import PendingPayment from "../components/shop/PendingPayment";

function displayName(order) {
  return order?.customer_name ?? order?.full_name ?? "";
}

function displayPhone(order) {
  return order?.customer_phone ?? order?.phone ?? "";
}

function addressLine(order) {
  return order?.shipping_address_line1 ?? order?.address ?? "";
}

function cityLine(order) {
  const city = order?.shipping_city ?? order?.city ?? "";
  const region = order?.shipping_region ?? "";
  const country = order?.shipping_country ?? "";
  return [city, region, country].filter(Boolean).join(", ");
}

function formatPaymentMethod(method) {
  if (!method) return "—";
  if (method === "manual_transfer") return "Bank transfer";
  return method.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

export default function OrderConfirmScreen({ navigation, route }) {
  const orderId = route.params?.orderId;
  const token = useUserStore((s) => s.token);
  const clearCart = useCartStore((s) => s.clearCart);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const [order, setOrder] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [version, setVersion] = React.useState(0);
  const { colors } = useAppTheme();
  const fmt = useFormatMoney();

  React.useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    void (async () => {
      const receipt = await readOrderReceipt(orderId);
      if (cancelled) return;
      if (receipt) {
        setOrder(receipt);
        setLoading(false);
      }
      if (!token) {
        if (!receipt) setLoading(false);
        return;
      }
      http
        .get(`/v1/customer/getMyOrder/${orderId}`)
        .then((r) => {
          if (!cancelled) setOrder(r.data.order ?? receipt ?? null);
        })
        .catch(() => {
          if (!cancelled && !receipt) setOrder(null);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    })();

    return () => {
      cancelled = true;
    };
  }, [orderId, token, version]);

  // Coming back from the payment page: check the order again.
  React.useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state === "active" && setVersion((n) => n + 1));
    return () => sub.remove();
  }, []);

  React.useEffect(() => {
    if (order?.payment_status !== "paid") return;
    clearCart();
    void fetchCart();
  }, [order?.payment_status, order?.id, clearCart, fetchCart]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "center" }}>
          <Text style={[screenTitleStyle(colors), { textAlign: "center" }]}>{ORDER_CONFIRM.loadFailedTitle}</Text>
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 12, lineHeight: 20 }}>
            {ORDER_CONFIRM.loadFailedGuest}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.reset({ index: 0, routes: [{ name: "Tabs" }] })}
            style={primaryButtonStyle(colors, { marginTop: 24 })}
          >
            <Text style={primaryButtonTextStyle(colors)}>{ORDER_CONFIRM.continueShopping}</Text>
          </TouchableOpacity>
          {token ? (
            <TouchableOpacity onPress={() => navigation.navigate("Orders")} style={{ marginTop: 14, alignItems: "center" }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{ORDER_CONFIRM.myOrders}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 14, alignItems: "center" }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{ORDER_CONFIRM.createAccountCta}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const pending = order.payment_status !== "paid" && order.order_status === "pending_payment";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: pending ? colors.accentSoft : colors.successBg }}
        >
          <Ionicons name={pending ? "time-outline" : "checkmark"} size={26} color={pending ? colors.text : colors.success} />
        </View>
        <Text style={[screenTitleStyle(colors), { marginTop: 16 }]}>Order placed</Text>
        <Text style={{ color: colors.muted, marginTop: 6, fontSize: 15, lineHeight: 21 }}>
          {order.order_number ? `Order ${order.order_number}. ` : ""}{pending ? ORDER_CONFIRM.pendingBody : ORDER_CONFIRM.receivedBody}
        </Text>
        {pending && token ? <PendingPayment key={version} order={order} colors={colors} onChanged={() => setVersion((n) => n + 1)} /> : null}

        <Text style={sectionTitleStyle(colors, { marginTop: 28, marginBottom: 10 })}>What happens next</Text>
        <View style={panelStyle(colors, { paddingHorizontal: 14 })}>
          {[
            [pending ? "time-outline" : "checkmark", pending ? "Waiting for your payment" : "Payment received"],
            ["cube-outline", "We confirm stock and pack your order"],
            ["airplane-outline", "Shipped to you"],
            ["location-outline", cityLine(order) ? `Delivered to ${cityLine(order)}` : "Delivered to you"],
          ].map(([icon, label], i) => (
            <View
              key={label}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}
            >
              <Ionicons name={icon} size={20} color={i === 0 && !pending ? colors.success : colors.text} />
              <Text style={{ flex: 1, fontSize: 15, color: colors.text, fontWeight: i === 0 ? "600" : "400" }}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={sectionTitleStyle(colors, { marginTop: 28 })}>Summary</Text>
        <SummaryRow colors={colors} label="Payment" value={formatPaymentMethod(order.payment_method)} />
        {displayName(order) ? <SummaryRow colors={colors} label="Name" value={displayName(order)} /> : null}
        {displayPhone(order) ? <SummaryRow colors={colors} label="Phone" value={displayPhone(order)} /> : null}
        {addressLine(order) ? <SummaryRow colors={colors} label="Address" value={addressLine(order)} /> : null}
        <SummaryRow colors={colors} total label="Total" value={fmt(order.total_tzs)} />

        {token ? (
          <TouchableOpacity
            onPress={() => navigation.navigate("AccountOrderDetail", { orderId: order.id })}
            style={primaryButtonStyle(colors, { marginTop: 28 })}
          >
            <Text style={primaryButtonTextStyle(colors)}>{ORDER_CONFIRM.viewOrderDetails}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => navigation.navigate("Register")} style={outlineButtonStyle(colors, { marginTop: 28 })}>
            <Text style={outlineButtonTextStyle(colors)}>{ORDER_CONFIRM.createAccountCta}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => navigation.reset({ index: 0, routes: [{ name: "Tabs" }] })}
          style={token ? outlineButtonStyle(colors, { marginTop: 12 }) : primaryButtonStyle(colors, { marginTop: 12 })}
        >
          <Text style={token ? outlineButtonTextStyle(colors) : primaryButtonTextStyle(colors)}>{ORDER_CONFIRM.continueShopping}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
