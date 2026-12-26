import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import http from "../../api/http";
import { useToastStore } from "../../stores/toastStore";
import { outlineButtonStyle, outlineButtonTextStyle, panelStyle } from "../../theme/ui";
import { CANCEL_ORDER } from "@shared/storefrontLabels.js";

/** Lets the customer cancel an order that is not paid yet, after asking once. */
export default function CancelOrder({ orderId, colors, onCancelled }) {
  const [asking, setAsking] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const cancel = async () => {
    setBusy(true);
    const toast = useToastStore.getState().show;
    try {
      await http.post(`/v1/orders/${orderId}/cancel`);
      toast(CANCEL_ORDER.done);
    } catch (e) {
      const msg = e?.response?.data?.error;
      toast(typeof msg === "string" ? msg : CANCEL_ORDER.error);
      setBusy(false);
    }
    onCancelled();
  };

  if (!asking) {
    return (
      <TouchableOpacity accessibilityRole="button" onPress={() => setAsking(true)} style={{ marginTop: 16, paddingVertical: 14 }}>
        <Text style={{ color: colors.dangerText, textAlign: "center", fontWeight: "600", fontSize: 16 }}>{CANCEL_ORDER.action}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={panelStyle(colors, { marginTop: 20, padding: 16, gap: 12 })}>
      <Text style={{ color: colors.text, fontSize: 15, lineHeight: 21 }}>{CANCEL_ORDER.question}</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => void cancel()} disabled={busy} style={outlineButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}>
        <Text style={[outlineButtonTextStyle(colors), { color: colors.dangerText }]}>{busy ? "Cancelling…" : CANCEL_ORDER.confirm}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={() => setAsking(false)} disabled={busy} style={{ paddingVertical: 10 }}>
        <Text style={{ color: colors.text, textAlign: "center", fontWeight: "600", fontSize: 16 }}>{CANCEL_ORDER.keep}</Text>
      </TouchableOpacity>
    </View>
  );
}
