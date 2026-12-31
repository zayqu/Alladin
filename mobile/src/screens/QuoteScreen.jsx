import React from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text, TextInput } from "../components/Text";
import Chip from "../components/shop/Chip";
import EmptyState from "../components/shop/EmptyState";
import { QuotePhoto, RequestProblem } from "../components/shop/RequestParts";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToAccountOrderDetail, navigateToCheckout, navigateToConversation } from "../navigation/getRootNavigation";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { useQuoteRequest } from "../hooks/useQuoteRequest";
import { useToastStore } from "../stores/toastStore";
import { inputStyle, outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle, sectionTitleStyle, tintButtonStyle } from "../theme/ui";
import { exactTzs } from "@shared/settlement.js";
import { REQUESTS, changes, isOpen, quoteName, quoteState, serverProblems, terms } from "@shared/requests.js";

/** One price: what it is, its terms, and accept, ask for changes or refuse. */
export default function QuoteScreen({ navigation, route }) {
  const { id, quoteId } = route.params;
  const authed = useRequireAuth(navigation, { nextScreen: "Quote", nextParams: route.params });
  const { colors } = useAppTheme();
  const headerHeight = useHeaderHeight();
  const { status, request, load } = useQuoteRequest(id, authed);
  const quote = request?.quotes.find((q) => String(q.id) === String(quoteId));
  /** "", "accept" or "changes" */
  const [doing, setDoing] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [parts, setParts] = React.useState([]);
  const [details, setDetails] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const scroll = React.useRef(null);
  const name = quote ? quoteName(quote) : null;
  React.useLayoutEffect(() => { if (name) navigation.setOptions({ title: name }); }, [navigation, name]);

  if (!authed || status !== "ready") return <RequestProblem status={authed ? status : "loading"} onRetry={() => load()} />;
  const page = { flex: 1, backgroundColor: colors.bg };
  const back = () => navigation.navigate("Request", { id });
  // Replaced by a newer version, or taken back: the request shows what counts now.
  if (!quote) return <SafeAreaView style={page} edges={["bottom", "left", "right"]}><EmptyState icon="pricetags-outline" title="This price is no longer valid" body="Open the request to see the newest one." action={REQUESTS.open} onAction={back} /></SafeAreaView>;

  const answer = async (kind) => {
    setBusy(true);
    try {
      await http.post(`/v1/customer/answerQuote/${id}`, { quote_id: quote.id, answer: kind, ...(kind === "changes" ? { parts, details: details.trim() || undefined } : {}) });
      if (kind !== "decline") useToastStore.getState().show(REQUESTS.changed);
      back();
    } catch (e) {
      useToastStore.getState().show(Object.values(serverProblems(e))[0] ?? REQUESTS.failed);
      void load();
    }
    setBusy(false);
  };
  const start = (what) => {
    setDoing(what);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };
  const open = isOpen(quote) && request.state !== "closed";
  const different = changes(quote);
  const body = { color: colors.text, fontSize: 15, lineHeight: 21 };
  const muted = { color: colors.muted, fontSize: 14, lineHeight: 20 };
  const heading = sectionTitleStyle(colors, { marginTop: 24, marginBottom: 10 });
  const button = (label, onPress, { look = "outline", disabled = false } = {}) => (
    <TouchableOpacity accessibilityRole="button" disabled={disabled || busy} onPress={onPress} style={({ gold: primaryButtonStyle, tint: tintButtonStyle, outline: outlineButtonStyle })[look](colors, { minHeight: 50, opacity: disabled || busy ? 0.5 : 1 })}>
      <Text style={(look === "gold" ? primaryButtonTextStyle : outlineButtonTextStyle)(colors)}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}>
        <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={panelStyle(colors, { padding: 16 })}>
            <Text style={muted}>Total before shipping</Text>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: "700" }}>{exactTzs(quote.total_tzs)}</Text>
            <Text style={[body, { marginTop: 2 }]}>{quote.quantity.toLocaleString("en-US")} × {exactTzs(quote.unit_price_tzs)}</Text>
            <Text style={[muted, { marginTop: 8, fontWeight: "600", color: quote.state === "expired" ? colors.dangerText : colors.text }]}>{quoteState(quote)}</Text>
          </View>
          {different.length ? (
            <View style={panelStyle(colors, { padding: 16, marginTop: 12 })}>
              <Text style={muted}>Changed from version {quote.before.version}</Text>
              {different.map((line) => <Text key={line} style={[body, { fontWeight: "500", marginTop: 4 }]}>{line}</Text>)}
            </View>
          ) : null}
          <View style={panelStyle(colors, { padding: 16, marginTop: 12 })}>
            <View style={{ flexDirection: "row", gap: 14 }}>
              <QuotePhoto quote={quote} size={96} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: "600" }} data-own="1">{quote.title}</Text>
                {quote.description ? <Text style={[body, { marginTop: 4 }]} data-own="1">{quote.description}</Text> : null}
              </View>
            </View>
            {quote.note ? <Text style={[body, { marginTop: 12 }]} data-own="1">{quote.note}</Text> : null}
          </View>
          <Text style={heading}>{REQUESTS.terms}</Text>
          <View style={panelStyle(colors, { paddingHorizontal: 16, paddingVertical: 6 })}>
            {terms(quote).map(([label, value]) => <View key={label} style={{ paddingVertical: 9 }}><Text style={muted}>{label}</Text><Text style={body}>{value}</Text></View>)}
          </View>
          <Text style={[muted, { marginTop: 14 }]}>{REQUESTS.notOrder}</Text>

          <View style={{ marginTop: 20, gap: 10 }}>
            {quote.order ? button(REQUESTS.orderOpen, () => navigateToAccountOrderDetail(navigation, quote.order.id), { look: "gold" }) : null}
            {quote.state === "expired" && request.state !== "closed" ? button(request.state === "looking" ? "We are working on a new price" : REQUESTS.update, () => void answer("update"), { look: "gold", disabled: request.state === "looking" }) : null}
            {open && doing === "" ? (
              <>
                {button(REQUESTS.accept, () => start("accept"), { look: "gold" })}
                {button(REQUESTS.change, () => start("changes"), { look: "tint" })}
                {button(REQUESTS.decline, () => Alert.alert(REQUESTS.declineAsk, undefined, [{ text: REQUESTS.notNow, style: "cancel" }, { text: REQUESTS.decline, style: "destructive", onPress: () => void answer("decline") }]))}
              </>
            ) : null}
            {open && doing === "accept" ? (
              <View style={panelStyle(colors, { padding: 16, gap: 12 })}>
                <Text style={sectionTitleStyle(colors)}>{REQUESTS.acceptTitle}</Text>
                <Text style={body}>{REQUESTS.acceptNote}</Text>
                <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={{ flexDirection: "row", gap: 10, paddingVertical: 6 }}>
                  <Ionicons name={agreed ? "checkbox" : "square-outline"} size={24} color={agreed ? colors.accent : colors.muted} />
                  <Text style={[body, { flex: 1 }]}>{REQUESTS.acceptTick}</Text>
                </TouchableOpacity>
                {button(REQUESTS.acceptNext, () => navigateToCheckout(navigation, { quote: quote.id }), { look: "gold", disabled: !agreed })}
                {button(REQUESTS.notNow, () => setDoing(""))}
              </View>
            ) : null}
            {open && doing === "changes" ? (
              <View style={panelStyle(colors, { padding: 16, gap: 12 })}>
                <Text style={sectionTitleStyle(colors)}>{REQUESTS.changeTitle}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{REQUESTS.changeParts.map((part) => <Chip key={part} label={part} active={parts.includes(part)} onPress={() => setParts((all) => (all.includes(part) ? all.filter((p) => p !== part) : [...all, part]))} />)}</View>
                <TextInput accessibilityLabel={REQUESTS.changeDetails} placeholder={REQUESTS.changeDetails} placeholderTextColor={colors.muted} multiline maxLength={1000} value={details} onChangeText={setDetails} style={[inputStyle(colors), { height: 96, paddingTop: 12, textAlignVertical: "top" }]} />
                <Text style={muted}>{REQUESTS.changeNote}</Text>
                {button(REQUESTS.changeSend, () => void answer("changes"), { look: "gold", disabled: !parts.length && !details.trim() })}
                {button(REQUESTS.notNow, () => setDoing(""))}
              </View>
            ) : null}
            <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation, { topic: `request-${id}` })} style={{ padding: 12, alignItems: "center" }}>
              <Text style={outlineButtonTextStyle(colors)}>{REQUESTS.question}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
