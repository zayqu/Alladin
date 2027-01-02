import React from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import CopyValue, { BankValues } from "./CopyValue";
import PaymentProof from "./PaymentProof";
import http from "../../api/http";
import { openPayment } from "../../utils/openPayment";
import { useFormatMoney } from "../../hooks/useFormatMoney";
import { useCurrencyStore } from "../../stores/currencyStore";
import { useToastStore } from "../../stores/toastStore";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, outlineButtonStyle, outlineButtonTextStyle } from "../../theme/ui";
import { HOLD, PART_PAID, holdEndsIn, holdState } from "@shared/orderHelp.js";
import { proofWaiting } from "@shared/paymentProof.js";
import { COPY, copyAmount, exactTzs, FOREIGN_PAYER } from "@shared/settlement.js";
import { CHECKOUT, ORDER_CONFIRM } from "@shared/storefrontLabels.js";

/** Unpaid order: shows bank details when paying by transfer, and every payment method that works now. */
export default function PendingPayment({ order, colors, onChanged }) {
  const [methods, setMethods] = React.useState(null);
  const [busy, setBusy] = React.useState("");
  const hold = holdState(order);
  // After the hold the products may be gone, so the bank details wait until the customer has checked.
  const instructions = hold === "ended" ? null : order.payment_instructions;

  /** Some of the money is in the bank already. */
  const part = order.part_paid;
  const amount = part?.missing_tzs ?? order.total_tzs;
  const fmt = useFormatMoney();
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;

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

  // The page may stay open until the products are no longer kept: ask again at that moment.
  React.useEffect(() => {
    const wait = holdEndsIn(order);
    if (wait === null) return undefined;
    const timer = setTimeout(() => onChanged?.(), wait);
    return () => clearTimeout(timer);
  }, [order, onChanged]);

  const pay = async (method) => {
    setBusy(method);
    try {
      const { data } = await http.post(`/v1/orders/${order.id}/pay`, { payment_method: method, from_app: true });
      if (data.payment.checkout_url) await openPayment(data.payment.checkout_url);
      else if (data.payment.switched_from) useToastStore.getState().show(ORDER_CONFIRM.switchedToManual);
      else if (hold === "ended") useToastStore.getState().show(HOLD.again);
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

  const proof = order.payment_method === "manual_transfer" ? <PaymentProof order={order} colors={colors} onSent={() => onChanged?.()} /> : null;
  if (proofWaiting(order)) return <View style={{ marginTop: 16 }}>{proof}</View>;

  if (hold === "ended") {
    return (
      <View style={panelStyle(colors, { marginTop: 16, padding: 16, gap: 14 })}>
        <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16, lineHeight: 22 }}>{HOLD.ended}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={() => void pay(order.payment_method)} disabled={busy !== ""} style={primaryButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}>
          <Text style={primaryButtonTextStyle(colors)}>{busy ? HOLD.checking : HOLD.check}</Text>
        </TouchableOpacity>
        {proof}
      </View>
    );
  }

  return (
    <View style={{ marginTop: 16, gap: 12 }}>
      {hold === "kept" ? <Text style={{ color: colors.text, fontSize: 15, lineHeight: 21 }}>{HOLD.kept(order)}</Text> : null}
      {instructions ? (
        <View style={panelStyle(colors, { padding: 16, gap: 10, borderWidth: 1.5, borderColor: colors.accent })}>
          <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text }}>{ORDER_CONFIRM.bankDetailsTitle}</Text>
          {part ? <Text style={{ color: colors.text, fontSize: 15, lineHeight: 21 }}>{PART_PAID.rest(part)}</Text> : null}
          <CopyValue value={copyAmount(amount)} label={COPY.amount} colors={colors}><Text selectable style={{ color: colors.text, fontSize: 20, fontWeight: "700" }}>{exactTzs(amount)}</Text></CopyValue>
          {part ? <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{PART_PAID.fee}</Text> : null}
          {displayCode && displayCode !== "TZS" ? <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>About {fmt(amount)}. {FOREIGN_PAYER}</Text> : null}
          <Text selectable style={{ color: colors.text, lineHeight: 22 }}>{instructions}</Text>
          <BankValues instructions={instructions} reference={order.order_number} colors={colors} />
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>{ORDER_CONFIRM.bankDetailsNote}</Text>
        </View>
      ) : null}
      {instructions ? proof : null}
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
