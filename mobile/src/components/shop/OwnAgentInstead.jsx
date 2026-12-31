import React from "react";
import { TouchableOpacity, View } from "react-native";
import http from "../../api/http";
import Field from "./Field";
import { Text } from "../Text";
import { useToastStore } from "../../stores/toastStore";
import { outlineButtonStyle, outlineButtonTextStyle, primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { AGENT_FIELDS, EMPTY_AGENT, SHIPPING, agentPayload } from "@shared/shipping.js";

/** On an order that Alladin would ship: take an own agent after all. */
export default function OwnAgentInstead({ order, colors, onChanged }) {
  const [form, setForm] = React.useState(null);
  const [errors, setErrors] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const button = (label, onPress, primary) => (
    <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onPress} style={(primary ? primaryButtonStyle : outlineButtonStyle)(colors, { marginTop: 12, opacity: busy ? 0.6 : 1 })}>
      <Text style={(primary ? primaryButtonTextStyle : outlineButtonTextStyle)(colors)}>{label}</Text>
    </TouchableOpacity>
  );

  if (!form) return button(SHIPPING.ownAgent, () => setForm(EMPTY_AGENT));

  const save = async () => {
    setBusy(true);
    try {
      await http.post(`/v1/customer/useOwnAgent/${order.id}`, agentPayload(form));
      useToastStore.getState().show(SHIPPING.ownAgentSaved);
      onChanged();
    } catch (error) {
      const problems = error?.response?.data?.errors ?? {};
      setErrors(Object.fromEntries(Object.entries(problems).map(([key, value]) => [key, [value].flat()[0]])));
      if (problems.shipping || !Object.keys(problems).length) useToastStore.getState().show(problems.shipping?.[0] ?? SHIPPING.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>{SHIPPING.agentTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{SHIPPING.ownAgentNote}</Text>
      {AGENT_FIELDS.map((f) => (
        <React.Fragment key={f.key}>
          <Field label={f.label} colors={colors} value={form[f.key]} keyboardType={f.phone ? "phone-pad" : "default"} onChangeText={(value) => { setForm((now) => ({ ...now, [f.key]: value })); setErrors((now) => ({ ...now, [f.error]: undefined })); }} />
          {errors[f.error] ? <Text accessibilityLiveRegion="polite" style={{ color: colors.dangerText, fontSize: 13, marginTop: 4 }}>{errors[f.error]}</Text> : null}
          {f.hint ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 6 }}>{f.hint}</Text> : null}
        </React.Fragment>
      ))}
      {button(busy ? "Saving…" : SHIPPING.ownAgentSave, () => void save(), true)}
      {button("Not now", () => setForm(null))}
    </View>
  );
}
