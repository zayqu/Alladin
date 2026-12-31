import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import http from "../api/http";
import { Text } from "../components/Text";
import RemoteImage from "../components/RemoteImage";
import Field from "../components/shop/Field";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { useToastStore } from "../stores/toastStore";
import { primaryButtonStyle, primaryButtonTextStyle, RADIUS, screenSubtitleStyle, screenTitleStyle } from "../theme/ui";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import { readPieces } from "@shared/quantity.js";
import { PROBLEM_REASONS, problemItems } from "@shared/orderProblems.js";

function Choices({ label, options, value, onChange, colors }) {
  return (
    <>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 22, marginBottom: 8 }}>{label}</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.value)}
              style={{
                minHeight: 44,
                justifyContent: "center",
                paddingHorizontal: 14,
                borderRadius: RADIUS.md,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? colors.accentInk : colors.borderStrong,
                backgroundColor: colors.surface,
              }}
            >
              <Text style={{ fontSize: 15, color: colors.text, fontWeight: selected ? "600" : "400" }}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}

export default function ReportProblemScreen({ navigation, route }) {
  const { orderId, orderNumber, items = [] } = route.params ?? {};
  const authed = useRequireAuth(navigation, { nextScreen: "Orders" });
  const headerHeight = useHeaderHeight();
  const { colors } = useAppTheme();
  const [itemId, setItemId] = React.useState(items.length === 1 ? items[0].id : null);
  const [reason, setReason] = React.useState(null);
  const [quantity, setQuantity] = React.useState("1");
  const [details, setDetails] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const item = items.find((i) => i.id === itemId);

  const submit = async () => {
    const pieces = readPieces(quantity);
    const missing = !item
      ? "Choose the item."
      : !reason
        ? "Choose what is wrong."
        : !(pieces >= 1 && pieces <= item.quantity)
          ? `Enter a whole number, from 1 to ${item.quantity}.`
          : details.trim().length < 5
            ? "Tell us what happened."
            : "";
    setError(missing);
    if (missing) return;
    setBusy(true);
    try {
      await http.post(`/v1/customer/reportProblem/${orderId}`, { order_item_id: item.id, reason, quantity: pieces, details: details.trim() });
      useToastStore.getState().show("Your report was sent");
      navigation.goBack();
    } catch (e) {
      setError(e?.response?.data?.error ?? "Couldn’t send. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!authed) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
      >
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <Text style={screenTitleStyle(colors)}>What’s wrong?</Text>
          <Text style={screenSubtitleStyle(colors)}>{orderNumber ? `Order ${orderNumber}` : null}</Text>

          {items.length > 1 ? (
            <Choices label="Item" colors={colors} value={itemId} onChange={setItemId} options={problemItems(items).map((i) => ({ value: i.id, label: i.label }))} />
          ) : (
            <Text style={{ marginTop: 16, fontSize: 16, fontWeight: "600", color: colors.text }} data-own="1">{item?.product_name}</Text>
          )}
          {item?.product_image ? (
            <View style={{ width: 88, height: 88, marginTop: 12, borderRadius: RADIUS.md, overflow: "hidden", borderWidth: 1, borderColor: colors.border }}>
              <RemoteImage uri={item.product_image} width={88} resizeMode="contain" containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }} accessibilityLabel={item.product_name} />
            </View>
          ) : null}
          <Choices label="Problem" colors={colors} value={reason} onChange={setReason} options={PROBLEM_REASONS.map((r) => ({ value: r, label: r }))} />

          <View style={{ marginTop: 8 }}>
            <Field label={item ? `Pieces affected (you ordered ${item.quantity})` : "Pieces affected"} colors={colors} value={quantity} onChangeText={setQuantity} keyboardType="number-pad" maxLength={6} />
            <Field label="What happened" colors={colors} value={details} onChangeText={setDetails} multiline maxLength={1500} style={{ minHeight: 110, textAlignVertical: "top" }} />
          </View>

          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 14 }}>
            We check every report before anything is collected or refunded. The answer appears on your order.
          </Text>
          {error ? <Text accessibilityLiveRegion="polite" style={{ marginTop: 14, fontSize: 15, color: colors.dangerText }}>{error}</Text> : null}
          <TouchableOpacity onPress={() => void submit()} disabled={busy} style={primaryButtonStyle(colors, { marginTop: 18, opacity: busy ? 0.7 : 1 })}>
            <Text style={primaryButtonTextStyle(colors)}>{busy ? "Sending…" : "Send report"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
