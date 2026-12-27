import React from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import http from "../api/http";
import { Text, TextInput } from "../components/Text";
import ListPicker from "../components/shop/ListPicker";
import { RequestProblem } from "../components/shop/RequestParts";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { useCurrencyStore } from "../stores/currencyStore";
import { useToastStore } from "../stores/toastStore";
import { RADIUS, inputStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";
import { CHAT } from "@shared/messages.js";
import { REQUESTS, newRequest, requestData, requestKey, requestProblems, serverProblems } from "@shared/requests.js";

/** "What does this cost?" A product page can bring its product along. */
export default function NewRequestScreen({ navigation, route }) {
  const { product, name } = route.params ?? {};
  const authed = useRequireAuth(navigation, { nextScreen: "NewRequest", nextParams: route.params });
  const { colors } = useAppTheme();
  const headerHeight = useHeaderHeight();
  const currency = useCurrencyStore((s) => s.list.find((c) => String(c.id) === String(s.selectedCurrencyId))?.code);
  const [form, setForm] = React.useState(() => ({ ...newRequest(), what: name ?? "" }));
  const [photos, setPhotos] = React.useState([]);
  const [countries, setCountries] = React.useState(["Tanzania"]);
  const [problems, setProblems] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  // The same key when it is sent again after a lost connection, so it arrives once.
  const [key] = React.useState(requestKey);
  const scroll = React.useRef(null);

  React.useEffect(() => {
    if (!authed) return;
    http.get("/v1/getDeliveryOptions", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
      .then(({ data }) => {
        setCountries(data.countries);
        setForm((f) => (f.deliver_city ? f : { ...f, deliver_country: data.last?.shipping_country ?? data.country ?? f.deliver_country, deliver_city: data.last?.shipping_city ?? "" }));
      })
      .catch(() => {});
  }, [authed]);

  if (!authed) return <RequestProblem status="loading" />;
  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setProblems((p) => ({ ...p, [field]: undefined }));
  };
  const show = (found) => {
    setProblems(found);
    if (["what", "details", "photos"].some((field) => found[field])) scroll.current?.scrollTo({ y: 0, animated: true });
  };
  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, exif: false, allowsMultipleSelection: true, selectionLimit: 5 - photos.length });
      if (!result.canceled) setPhotos((all) => [...all, ...result.assets].slice(0, 5));
    } catch {
      useToastStore.getState().show(CHAT.photoFailed);
    }
  };
  const send = async () => {
    const found = requestProblems(form);
    if (Object.keys(found).length) return show(found);
    setBusy(true);
    try {
      // In a browser (the test copy of the app) the picker gives the file itself.
      const files = photos.map((photo, n) => photo.file ?? { uri: photo.uri, name: `photo-${n}.jpg`, type: photo.mimeType ?? "image/jpeg" });
      const { data } = await http.post("/v1/customer/addQuoteRequest", requestData(form, { files, currency, product, key }), { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 });
      useToastStore.getState().show(REQUESTS.sent);
      navigation.replace("Request", { id: data.id });
    } catch (error) {
      const said = serverProblems(error);
      show(said);
      useToastStore.getState().show(Object.values(said)[0] ?? REQUESTS.failed);
      setBusy(false);
    }
  };

  const small = { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 5 };
  const wrong = (field) => (problems[field] ? <Text accessibilityRole="alert" style={[small, { color: colors.dangerText }]}>{problems[field]}</Text> : null);
  const field = (id, title, { hint, style, ...extra } = {}) => (
    <View style={style}>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 16 }}>{title}</Text>
      <TextInput accessibilityLabel={title} value={form[id]} onChangeText={(text) => set(id, text)} placeholderTextColor={colors.muted} {...extra}
        style={[inputStyle(colors, { marginTop: 6 }), extra.multiline ? { height: 110, paddingTop: 12, textAlignVertical: "top" } : null, problems[id] ? { borderColor: colors.dangerText } : null]} />
      {wrong(id) ?? (hint ? <Text style={small}>{hint}</Text> : null)}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}>
        <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          {field("what", REQUESTS.what, { maxLength: 200, placeholder: REQUESTS.whatHint })}
          {field("details", REQUESTS.details, { maxLength: 2000, multiline: true, placeholder: REQUESTS.detailsHint })}
          <Text style={{ color: colors.muted, fontSize: 14, marginTop: 16 }}>{REQUESTS.photos}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
            {photos.map((photo) => (
              <View key={photo.uri}>
                <Image source={{ uri: photo.uri }} accessibilityLabel={CHAT.photo} style={{ width: 80, height: 80, borderRadius: RADIUS.sm }} />
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={REQUESTS.removePhoto} onPress={() => setPhotos((all) => all.filter((p) => p !== photo))} hitSlop={8} style={{ position: "absolute", top: -7, right: -7, padding: 4, borderRadius: 14, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border }}>
                  <Ionicons name="close" size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < 5 ? (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={REQUESTS.addPhoto} onPress={() => void pick()} style={{ width: 80, height: 80, borderRadius: RADIUS.sm, borderWidth: 1, borderStyle: "dashed", borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="add" size={26} color={colors.text} />
              </TouchableOpacity>
            ) : null}
          </View>
          {wrong("photos")}
          <View style={{ flexDirection: "row", gap: 12 }}>
            {field("quantity", REQUESTS.quantity, { style: { flex: 1 }, keyboardType: "number-pad", placeholder: "200" })}
            {field("unit", REQUESTS.unit, { style: { flex: 1 }, maxLength: 24 })}
          </View>
          {field("target_price", `${REQUESTS.target}${currency ? `, ${currency}` : ""}`, { keyboardType: "decimal-pad", hint: REQUESTS.targetHint })}
          <ListPicker title={REQUESTS.country} value={form.deliver_country} options={countries} onChange={(value) => set("deliver_country", value)} colors={colors} invalid={Boolean(problems.deliver_country)} />
          {field("deliver_city", REQUESTS.city, { maxLength: 128 })}
          {field("needed_by", REQUESTS.needed, { placeholder: REQUESTS.neededHint, keyboardType: "numbers-and-punctuation", maxLength: 10 })}
          <Text style={[small, { marginTop: 20 }]}>{REQUESTS.privacy}</Text>
          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void send()} style={primaryButtonStyle(colors, { marginTop: 16, minHeight: 50, opacity: busy ? 0.6 : 1 })}>
            <Text style={primaryButtonTextStyle(colors)}>{busy ? REQUESTS.sending : REQUESTS.send}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
