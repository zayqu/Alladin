import React from "react";
import { ActivityIndicator, Alert, Linking, ScrollView, Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import RemoteImage from "../components/RemoteImage";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import AccountNav from "../components/shop/AccountNav";
import { OrderStatusBadge, PaymentStatusBadge } from "../components/shop/StatusBadge";
import { panelStyle, screenTitleStyle, screenSubtitleStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { resumePesapalPayment } from "../utils/resumePesapalPayment";

function formatPaymentMethod(method) {
  if (!method) return "—";
  return method.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

export default function AccountOrderDetailScreen({ navigation, route }) {
  const orderId = route.params?.orderId;
  const [order, setOrder] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [activities, setActivities] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [paying, setPaying] = React.useState(false);
  const { colors, isDark } = useAppTheme();
  const fmt = useFormatMoney();

  React.useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    http
      .get(`/v1/customer/getMyOrder/${orderId}`)
      .then((r) => {
        setOrder(r.data.order ?? null);
        setItems(Array.isArray(r.data.items) ? r.data.items : []);
        setActivities(Array.isArray(r.data.activities) ? r.data.activities : []);
      })
      .catch(() => {
        setOrder(null);
        setItems([]);
        setActivities([]);
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 20 }}>
        <Text style={{ color: colors.text }}>Order not found.</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Orders")} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.accent, fontWeight: "700" }}>Back to orders</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const lineItems = items.length ? items : order.items ?? [];
  const timeline = activities.length ? activities : [];
  const shippingFee = Number(order.shipping_fee_tzs ?? order.shipping_cost_tzs ?? 0);
  const pendingPesapal = order.payment_method === "pesapal" && order.payment_status !== "paid";

  const handlePesapalPay = async () => {
    if (!order?.id || paying) return;
    setPaying(true);
    try {
      const url = await resumePesapalPayment(order.id, {
        guestEmail: order.guest_email ?? order.customer_email,
        guestPhone: order.customer_phone ?? order.guest_phone,
      });
      if (!url) {
        Alert.alert("Payment", ORDER_CONFIRM.resumePesapalError);
        return;
      }
      await Linking.openURL(url);
    } catch (e) {
      const msg = e?.response?.data?.error ?? ORDER_CONFIRM.resumePesapalError;
      Alert.alert("Payment", typeof msg === "string" ? msg : ORDER_CONFIRM.resumePesapalError);
    } finally {
      setPaying(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <Text style={{ color: colors.accent, fontWeight: "700" }}>Orders</Text>
        </TouchableOpacity>
        <AccountNav navigation={navigation} />

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Text style={screenTitleStyle(colors)}>Order #{order.id}</Text>
            <Text style={screenSubtitleStyle(colors)}>
              Placed{" "}
              {new Date(order.created_at).toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <OrderStatusBadge status={order.order_status} colors={colors} isDark={isDark} />
            <PaymentStatusBadge status={order.payment_status} colors={colors} isDark={isDark} />
          </View>
        </View>

        <View style={[panelStyle(colors), { marginTop: 20, padding: 14 }]}>
          <Text style={{ fontWeight: "800", color: colors.text, marginBottom: 4 }}>Items ordered</Text>
          {lineItems.map((line) => (
            <View key={line.id} style={{ flexDirection: "row", marginTop: 12, gap: 12, alignItems: "center" }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 6,
                  overflow: "hidden",
                  backgroundColor: colors.bgMuted ?? colors.surface,
                }}
              >
                {line.product_image ? (
                  <RemoteImage uri={line.product_image} containerStyle={{ flex: 1 }} accessibilityLabel={line.product_name} />
                ) : (
                  <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name="cube-outline" size={28} color={colors.muted} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontWeight: "700", color: colors.text, fontSize: 14 }} numberOfLines={2}>
                  {line.product_name}
                </Text>
                <Text style={{ color: colors.muted, marginTop: 4, fontSize: 12 }}>
                  {fmt(line.unit_price_tzs)} × {line.quantity}
                </Text>
              </View>
              <Text style={{ fontWeight: "800", color: colors.text, fontSize: 14 }}>
                {fmt(line.line_total_tzs ?? line.total_price_tzs)}
              </Text>
            </View>
          ))}

          <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Subtotal</Text>
              <Text style={{ color: colors.text }}>{fmt(order.subtotal_tzs)}</Text>
            </View>
            {Number(order.discount_tzs) > 0 ? (
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: "#16a34a", fontSize: 14 }}>Discount ({order.coupon_code})</Text>
                <Text style={{ color: "#16a34a" }}>− {fmt(order.discount_tzs)}</Text>
              </View>
            ) : null}
            {shippingFee > 0 ? (
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: colors.muted, fontSize: 14 }}>Shipping</Text>
                <Text style={{ color: colors.text }}>{fmt(shippingFee)}</Text>
              </View>
            ) : null}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingTop: 10,
                marginTop: 4,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              }}
            >
              <Text style={{ fontWeight: "900", color: colors.text, fontSize: 16 }}>Total</Text>
              <Text style={{ fontWeight: "900", color: colors.accent, fontSize: 16 }}>{fmt(order.total_tzs)}</Text>
            </View>
          </View>
        </View>

        {timeline.length > 0 ? (
          <View style={[panelStyle(colors), { marginTop: 16, padding: 14 }]}>
            <Text style={{ fontWeight: "800", color: colors.text, marginBottom: 12 }}>Order updates</Text>
            {timeline.map((event, idx) => (
              <View key={event.id ?? idx} style={{ flexDirection: "row", gap: 12, marginBottom: idx < timeline.length - 1 ? 16 : 0 }}>
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={idx === 0 ? colors.accent : colors.muted}
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: colors.text, fontSize: 14, textTransform: "capitalize" }}>
                    {event.title}
                  </Text>
                  {event.detail ? (
                    <Text style={{ color: colors.muted, marginTop: 4, fontSize: 13, lineHeight: 18, textTransform: "capitalize" }}>
                      {event.detail}
                    </Text>
                  ) : null}
                  <Text style={{ color: colors.muted, marginTop: 4, fontSize: 11 }}>
                    {new Date(event.created_at).toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[panelStyle(colors), { marginTop: 16, padding: 14 }]}>
          <Text style={{ fontWeight: "800", color: colors.text, marginBottom: 8 }}>Delivery address</Text>
          <Text style={{ fontWeight: "700", color: colors.text, fontSize: 14 }}>
            {order.customer_name ?? order.full_name ?? "—"}
          </Text>
          <Text style={{ color: colors.muted, marginTop: 4, fontSize: 13 }}>{order.customer_phone ?? order.phone ?? ""}</Text>
          <Text style={{ color: colors.muted, marginTop: 8, fontSize: 13, lineHeight: 20 }}>
            {order.shipping_address_line1 ?? order.address ?? ""}
            {"\n"}
            {[order.shipping_city ?? order.city, order.shipping_region, order.shipping_country].filter(Boolean).join(", ")}
          </Text>
          {(order.shipping_notes ?? order.notes) ? (
            <Text style={{ color: colors.muted, marginTop: 8, fontSize: 12, fontStyle: "italic" }}>
              Note: {order.shipping_notes ?? order.notes}
            </Text>
          ) : null}
        </View>

        <View style={[panelStyle(colors), { marginTop: 12, padding: 14 }]}>
          <Text style={{ fontWeight: "800", color: colors.text, marginBottom: 8 }}>Payment</Text>
          <Text style={{ color: colors.muted, fontSize: 14 }}>{formatPaymentMethod(order.payment_method)}</Text>
          <View style={{ marginTop: 8, alignSelf: "flex-start" }}>
            <PaymentStatusBadge status={order.payment_status} colors={colors} isDark={isDark} />
          </View>
          {pendingPesapal ? (
            <>
              <Text style={{ color: colors.muted, marginTop: 12, fontSize: 13, lineHeight: 18 }}>
                {ORDER_CONFIRM.completePesapalPaymentHint}
              </Text>
              <TouchableOpacity
                onPress={() => void handlePesapalPay()}
                disabled={paying}
                style={primaryButtonStyle(colors, { marginTop: 12, opacity: paying ? 0.6 : 1 })}
              >
                <Text style={primaryButtonTextStyle(colors)}>
                  {paying ? "Opening Pesapal…" : ORDER_CONFIRM.completePesapalPayment}
                </Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
