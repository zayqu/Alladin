import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import CopyValue, { BankValues } from "./CopyValue";
import http from "../../api/http";
import { useFormatMoney } from "../../hooks/useFormatMoney";
import { useCurrencyStore } from "../../stores/currencyStore";
import { useNavigation } from "@react-navigation/native";
import { navigateToConversation } from "../../navigation/getRootNavigation";
import { useToastStore } from "../../stores/toastStore";
import { RADIUS, outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { CHAT } from "@shared/messages.js";
import { SHIPPING } from "@shared/shipping.js";
import { COPY, copyAmount, exactTzs } from "@shared/settlement.js";
import { dateLocale } from "@shared/i18n/translate.js";

/** The shipping price of a paid order: wait for it, answer it, pay it. */
export default function ShippingQuote({ order, quote, colors, onChanged }) {
  const navigation = useNavigation();
  const [busy, setBusy] = React.useState("");
  const fmt = useFormatMoney();
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;

  const answer = async (accept) => {
    setBusy(accept ? "yes" : "no");
    try {
      await http.post(`/v1/customer/answerShippingQuote/${order.id}`, { quote_id: quote.id, accept });
    } catch (e) {
      const problems = e?.response?.data?.errors;
      useToastStore.getState().show(problems ? Object.values(problems).flat()[0] : SHIPPING.failed);
    }
    setBusy("");
    onChanged();
  };

  const body = { color: colors.text, fontSize: 15, lineHeight: 21 };
  const muted = { color: colors.muted, fontSize: 14, lineHeight: 20 };
  const status = quote?.status ?? "waiting";
  const box = { backgroundColor: colors.accentSoft, borderRadius: RADIUS.md, padding: 14, gap: 8 };
  const amount = quote ? (
    <>
      <Text selectable style={{ color: colors.text, fontSize: 22, fontWeight: "700" }}>{exactTzs(quote.amount_tzs)}</Text>
      {displayCode && displayCode !== "TZS" ? <Text style={[body, { fontSize: 14 }]}>About {fmt(quote.amount_tzs)}. You pay in shillings.</Text> : null}
    </>
  ) : null;

  return (
    <View style={panelStyle(colors, { padding: 16, gap: 12 })}>
      {status === "waiting" ? <Text style={muted}>{SHIPPING.waiting}</Text> : null}
      {status === "paid" ? <Text style={body}>{exactTzs(quote.amount_tzs)}. {SHIPPING.paid}</Text> : null}
      {status === "expired" || status === "declined" ? (
        <>
          <Text style={body}>{SHIPPING[status]}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation, { topic: order.id })} style={tintButtonStyle(colors)}>
            <Text style={outlineButtonTextStyle(colors)}>{CHAT.start}</Text>
          </TouchableOpacity>
        </>
      ) : null}
      {status === "accepted" ? (
        <View style={box}>
          <Text style={[body, { fontWeight: "600" }]}>{SHIPPING.accepted}</Text>
          <CopyValue value={copyAmount(quote.amount_tzs)} label={COPY.amount} colors={colors}>{amount}</CopyValue>
          <Text selectable style={body}>{quote.instructions}</Text>
          <BankValues instructions={quote.instructions} reference={quote.reference} colors={colors} />
          <Text style={muted}>{SHIPPING.acceptedNote}</Text>
        </View>
      ) : null}
      {status === "offered" ? (
        <>
          <Text style={body}>{SHIPPING.offered}</Text>
          <View style={box}>
            {amount}
            {quote.note ? <Text style={body} data-own="1">{quote.note}</Text> : null}
            <Text style={muted}>
              Valid until {new Date(`${quote.valid_until}T12:00:00`).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}. {SHIPPING.notIncluded}
            </Text>
          </View>
          <TouchableOpacity accessibilityRole="button" disabled={busy !== ""} onPress={() => void answer(true)} style={primaryButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}>
            <Text style={primaryButtonTextStyle(colors)}>{busy === "yes" ? "Saving…" : SHIPPING.accept}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={busy !== ""} onPress={() => void answer(false)} style={outlineButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}>
            <Text style={outlineButtonTextStyle(colors)}>{busy === "no" ? "Saving…" : SHIPPING.refuse}</Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );
}
