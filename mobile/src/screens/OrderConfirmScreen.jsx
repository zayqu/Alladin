import React from "react";
import { ActivityIndicator, Alert, Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";
import { useCartStore } from "../stores/cartStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { readOrderReceipt } from "../utils/checkoutDraft";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, outlineButtonStyle, outlineButtonTextStyle, screenTitleStyle } from "../theme/ui";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { resumePesapalPayment } from "../utils/resumePesapalPayment";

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
  return method.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

export default function OrderConfirmScreen({ navigation, route }) {
  const orderId = route.params?.orderId;
  const token = useUserStore((s) => s.token);
  const clearCart = useCartStore((s) => s.clearCart);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const [order, setOrder] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [paying, setPaying] = React.useState(false);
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
  }, [orderId, token]);

  React.useEffect(() => {
    if (!order || order.payment_status !== "paid") return;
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
              <Text style={{ color: colors.accent, fontWeight: "700" }}>{ORDER_CONFIRM.myOrders}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 14, alignItems: "center" }}>
              <Text style={{ color: colors.accent, fontWeight: "700" }}>{ORDER_CONFIRM.createAccountCta}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const pendingManual = order.payment_method === "manual_transfer" && order.payment_status !== "paid";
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
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Ionicons name="checkmark-circle" size={72} color="#34d399" style={{ alignSelf: "center", marginBottom: 16 }} />
        <Text style={[screenTitleStyle(colors), { fontSize: 24, textAlign: "center" }]}>{ORDER_CONFIRM.thankYou}</Text>
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 12, lineHeight: 20 }}>
          {pendingPesapal
            ? ORDER_CONFIRM.pendingPesapalBody
            : pendingManual
              ? ORDER_CONFIRM.pendingManualBody
              : ORDER_CONFIRM.receivedBody}
        </Text>
        {pendingManual ? (
          <Text style={{ marginTop: 16, color: colors.text, textAlign: "center", lineHeight: 20, paddingHorizontal: 8, fontSize: 13 }}>
            {ORDER_CONFIRM.pendingPaymentNote}
          </Text>
        ) : null}
        {pendingPesapal ? (
          <>
            <Text style={{ marginTop: 16, color: colors.text, textAlign: "center", lineHeight: 20, paddingHorizontal: 8, fontSize: 13 }}>
              {ORDER_CONFIRM.completePesapalPaymentHint}
            </Text>
            <TouchableOpacity
              onPress={() => void handlePesapalPay()}
              disabled={paying}
              style={primaryButtonStyle(colors, { marginTop: 20, opacity: paying ? 0.6 : 1 })}
            >
              <Text style={primaryButtonTextStyle(colors)}>{paying ? "Opening Pesapal…" : ORDER_CONFIRM.completePesapalPayment}</Text>
            </TouchableOpacity>
          </>
        ) : null}

        <View style={panelStyle(colors, { marginTop: 28, padding: 18, gap: 10 })}>
          {order.order_number ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Order number</Text>
              <Text style={{ fontWeight: "800", color: colors.text, flex: 1, textAlign: "right" }}>{order.order_number}</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>Reference ID</Text>
            <Text style={{ fontWeight: "800", color: colors.text }}>#{order.id}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>Status</Text>
            <Text style={{ fontWeight: "700", color: colors.accent, fontSize: 12 }}>
              {(order.order_status ?? "").replace(/_/g, " ").toUpperCase()}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>Payment</Text>
            <Text style={{ fontWeight: "600", color: colors.text, fontSize: 12 }}>{formatPaymentMethod(order.payment_method)}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>Total</Text>
            <Text style={{ fontWeight: "900", color: colors.accent, fontSize: 16 }}>{fmt(order.total_tzs)}</Text>
          </View>
          {(displayName(order) || addressLine(order)) ? (
            <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Delivering to</Text>
              <Text style={{ fontWeight: "600", color: colors.text, marginTop: 6, fontSize: 14 }}>
                {displayName(order)}
                {displayPhone(order) ? ` · ${displayPhone(order)}` : ""}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4, fontSize: 13, lineHeight: 18 }}>
                {addressLine(order)}
                {cityLine(order) ? `\n${cityLine(order)}` : ""}
              </Text>
            </View>
          ) : null}
        </View>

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
