import React from "react";
import { countryName } from "@shared/i18n/translate.js";
import { Alert, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text } from "../components/Text";
import { PrivatePhoto, QuotePhoto, RequestProblem, RequestStateLine } from "../components/shop/RequestParts";
import { ListRows, SummaryRow } from "../components/shop/Rows";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToAccountOrderDetail, navigateToConversation } from "../navigation/getRootNavigation";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { useQuoteRequest } from "../hooks/useQuoteRequest";
import { useToastStore } from "../stores/toastStore";
import { outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle, sectionTitleStyle } from "../theme/ui";
import { exactTzs } from "@shared/settlement.js";
import { REQUESTS, amountLine, compareRows, isOpen, neededLine, progress, quoteName, quoteState } from "@shared/requests.js";

/** One request: how far it is, the prices below each other, and the way to the messages. */
export default function RequestScreen({ navigation, route }) {
  const { id } = route.params;
  const authed = useRequireAuth(navigation, { nextScreen: "Request", nextParams: route.params });
  const { colors } = useAppTheme();
  const { status, request, load, set } = useQuoteRequest(id, authed);
  const number = request?.number;
  React.useLayoutEffect(() => { if (number) navigation.setOptions({ title: number }); }, [navigation, number]);

  if (!authed || status !== "ready") return <RequestProblem status={authed ? status : "loading"} onRetry={() => load()} />;
  const close = async () => {
    try {
      const { data } = await http.post(`/v1/customer/closeQuoteRequest/${id}`);
      set(data.request);
    } catch {
      useToastStore.getState().show(REQUESTS.failed);
    }
  };
  const body = { color: colors.text, fontSize: 15, lineHeight: 21 };
  const muted = { color: colors.muted, fontSize: 14, lineHeight: 20 };
  const title = sectionTitleStyle(colors, { marginTop: 28, marginBottom: 10 });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={{ color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: "700" }}>{request.what}</Text>
        <Text style={[muted, { marginTop: 4 }]}>{amountLine(request)}, {countryName(request.deliver_country)}{request.needed_by ? `. ${neededLine(request)}` : ""}</Text>
        <RequestStateLine row={request} />
        {request.details ? <Text style={[body, { marginTop: 12 }]} data-own="1">{request.details}</Text> : null}
        {request.photos.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>{request.photos.map((photo) => <PrivatePhoto key={photo} path={`getRequestPhoto/${photo}`} size={88} label={REQUESTS.photosTitle} />)}</View> : null}

        {request.quotes.length ? <Text style={title}>{REQUESTS.prices}</Text> : null}
        {request.quotes.filter(isOpen).length > 1 ? <Text style={[muted, { marginBottom: 10 }]}>{REQUESTS.compareNote}</Text> : null}
        <View style={{ gap: 12 }}>
          {request.quotes.map((quote) => {
            const open = isOpen(quote);
            const offer = open && request.state !== "ordered";
            return (
              <View key={quote.id} style={panelStyle(colors, { padding: 16 })}>
                <View style={{ flexDirection: "row", gap: 12, marginBottom: 6 }}>
                  <QuotePhoto quote={quote} />
                  <View style={{ flex: 1 }}>
                    <Text style={muted}>{quoteName(quote)}</Text>
                    <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }} data-own="1">{quote.title}</Text>
                  </View>
                </View>
                {open ? compareRows(quote).map(([label, value]) => <SummaryRow key={label} label={label} value={value} colors={colors} />) : <Text style={body}>{exactTzs(quote.unit_price_tzs)} each. {quoteState(quote)}</Text>}
                <TouchableOpacity accessibilityRole="button" onPress={() => (quote.order ? navigateToAccountOrderDetail(navigation, quote.order.id) : navigation.navigate("Quote", { id, quoteId: quote.id }))} style={(offer ? primaryButtonStyle : outlineButtonStyle)(colors, { marginTop: 14 })}>
                  <Text style={(offer ? primaryButtonTextStyle : outlineButtonTextStyle)(colors)}>{quote.order ? REQUESTS.orderOpen : offer ? "See and accept" : REQUESTS.open}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {request.state === "closed" ? null : (
          <>
            <Text style={title}>{REQUESTS.progress}</Text>
            <View style={panelStyle(colors, { paddingHorizontal: 16, paddingVertical: 6 })}>
              {progress(request).map((step) => (
                <View key={step.title} accessible accessibilityLabel={`${step.title}. ${step.done ? "Done" : "Not yet"}`} style={{ flexDirection: "row", gap: 12, paddingVertical: 10 }}>
                  <Ionicons name={step.done ? "checkmark-circle" : "ellipse-outline"} size={22} color={step.done ? colors.success : colors.muted} />
                  <View style={{ flex: 1 }}>
                    <Text style={[body, { fontWeight: "500" }]}>{step.title}</Text>
                    {step.hint ? <Text style={muted}>{step.hint}</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
        <ListRows colors={colors} style={{ marginTop: 20 }} rows={[{ icon: "chatbubble-ellipses-outline", title: REQUESTS.messages, hint: request.unread ? `${request.unread} new` : undefined, onPress: () => navigateToConversation(navigation, { topic: `request-${id}` }) }]} />
        {["ordered", "closed"].includes(request.state) ? null : (
          <TouchableOpacity accessibilityRole="button" onPress={() => Alert.alert(REQUESTS.closeAsk, undefined, [{ text: REQUESTS.notNow, style: "cancel" }, { text: REQUESTS.closeYes, style: "destructive", onPress: () => void close() }])} style={outlineButtonStyle(colors, { marginTop: 20 })}>
            <Text style={outlineButtonTextStyle(colors)}>{REQUESTS.close}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
