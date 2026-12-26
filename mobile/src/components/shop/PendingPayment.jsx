import React from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import http from "../../api/http";
import { openPayment } from "../../utils/openPayment";
import { useToastStore } from "../../stores/toastStore";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, outlineButtonStyle, outlineButtonTextStyle } from "../../theme/ui";
import { exactTzs } from "@shared/settlement.js";
import { CHECKOUT, ORDER_CONFIRM } from "@shared/storefrontLabels.js";

/** Unpaid order: shows bank details when paying by transfer, and every payment method that works now. */
export default function PendingPayment({ order, colors, onChanged }) {
  const [methods, setMethods] = React.useState(null);
  const [busy, setBusy] = React.useState("");
  const instructions = order.payment_instructions;

  React.useEffect(() => {
    let active = true;
    http
      .get("/v1/getPaymentMethodsPublic")
      .then((r) => active && setMethods(r.data.payment_methods ?? []))
      .catch(() => active && setMethods([]));
    return () => {
      active = false;
    };
  }, []);

  const pay = async (method) => {
    setBusy(method);
    try {
      const { data } = await http.post(`/v1/orders/${order.id}/pay`, { payment_method: method, from_app: true });
      if (data.payment.checkout_url) await openPayment(data.payment.checkout_url);
      else if (data.payment.switched_from) useToastStore.getState().show(ORDER_CONFIRM.switchedToManual);
      onChanged?.();
    } catch (e) {
      const msg = e?.response?.data?.error;
      Alert.alert("Payment", typeof msg === "string" ? msg : ORDER_CONFIRM.payError);
    } finally {
      setBusy("");
    }
  };

  const options = (methods ?? []).filter((m) => !(instructions && m.value === order.payment_method));
  const buttonStyle = instructions ? outlineButtonStyle : primaryButtonStyle;
  const buttonTextStyle = instructions ? outlineButtonTextStyle : primaryButtonTextStyle;

  return (
    <View style={{ marginTop: 16, gap: 12 }}>
      {instructions ? (
        <View style={panelStyle(colors, { padding: 16, gap: 10, borderWidth: 1.5, borderColor: colors.accent })}>
          <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text }}>{ORDER_CONFIRM.bankDetailsTitle}</Text>
          <Text selectable style={{ color: colors.text, fontSize: 20, fontWeight: "700" }}>{exactTzs(order.total_tzs)}</Text>
          <Text selectable style={{ color: colors.text, lineHeight: 22 }}>{instructions}</Text>
          <Text selectable style={{ color: colors.text, fontWeight: "700" }}>Reference: {order.order_number}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>{ORDER_CONFIRM.bankDetailsNote}</Text>
        </View>
      ) : null}
      {options.length > 0 ? (
        <>
          <Text style={{ color: colors.muted, fontWeight: "600" }}>
            {instructions ? ORDER_CONFIRM.chooseAnother : ORDER_CONFIRM.chooseMethod}
          </Text>
          {options.map((m) => (
            <TouchableOpacity
              key={m.value}
              accessibilityRole="button"
              onPress={() => void pay(m.value)}
              disabled={busy !== ""}
              style={buttonStyle(colors, { opacity: busy ? 0.6 : 1 })}
            >
              <Text style={buttonTextStyle(colors)}>{busy === m.value ? "Opening…" : m.label}</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : methods && !instructions ? (
        <Text style={{ color: colors.muted, lineHeight: 20 }}>{CHECKOUT.paymentMethodsUnavailable}</Text>
      ) : null}
    </View>
  );
}
