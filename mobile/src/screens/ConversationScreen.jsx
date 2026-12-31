import React from "react";
import { ActivityIndicator, AppState, FlatList, Image, KeyboardAvoidingView, Platform, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import http from "../api/http";
import { API_BASE_URL } from "../constants/config";
import { Text, TextInput } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { navigateToAccountOrderDetail } from "../navigation/getRootNavigation";
import { useToastStore } from "../stores/toastStore";
import { useUserStore } from "../stores/userStore";
import { RADIUS, inputStyle, outlineButtonStyle, outlineButtonTextStyle } from "../theme/ui";
import { CHAT, dayAbove } from "@shared/messages.js";
import { serverDate } from "@shared/serverTime.js";
import { makeUseThread } from "@shared/thread.js";
import { dateLocale } from "@shared/i18n/translate.js";

const useThread = makeUseThread(React, {
  http,
  read: (topic) => `/v1/customer/getConversation/${topic}`,
  send: (topic) => `/v1/customer/sendMessage/${topic}`,
});
const time = (value) => serverDate(value).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });

/** Signed out in the meantime: sign in and come back to this conversation. */
export default function ConversationScreen({ navigation, route }) {
  const topic = String(route.params?.topic ?? "general");
  const authed = useRequireAuth(navigation, { nextScreen: "Conversation", nextParams: route.params });
  const { colors } = useAppTheme();
  if (!authed) return <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.accent} /></View>;
  return <Conversation key={topic} topic={topic} product={route.params?.product} navigation={navigation} colors={colors} />;
}

function Conversation({ topic, product, navigation, colors }) {
  const chat = useThread(topic, { product, isActive: () => AppState.currentState === "active" && navigation.isFocused() });
  const token = useUserStore((s) => s.token);
  const headerHeight = useHeaderHeight();
  const [text, setText] = React.useState("");
  const [photo, setPhoto] = React.useState(null);
  const [about, setAbout] = React.useState(true);
  const orderNumber = chat.order?.order_number;
  const requestNumber = chat.request?.number;
  const requestId = topic.startsWith("request-") ? topic.slice(8) : null;

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: topic === "general" ? CHAT.general : requestId ? (requestNumber ? CHAT.request(requestNumber) : "Price request") : orderNumber ? CHAT.order(orderNumber) : "Your order",
      headerRight: topic === "general" ? undefined : () => (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={requestId ? "Open the request" : "Open the order"} onPress={() => (requestId ? navigation.navigate("Request", { id: requestId }) : navigateToAccountOrderDetail(navigation, Number(topic)))} style={{ padding: 10 }}>
          <Ionicons name={requestId ? "pricetags-outline" : "cube-outline"} size={22} color={colors.text} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, topic, orderNumber, requestNumber, requestId, colors.text]);

  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, exif: false });
      if (!result.canceled && result.assets?.[0]) setPhoto(result.assets[0]);
    } catch {
      useToastStore.getState().show(CHAT.photoFailed);
    }
  };

  const page = { flex: 1, backgroundColor: colors.bg };
  if (chat.status === "loading") return <View style={[page, { justifyContent: "center" }]}><ActivityIndicator color={colors.accent} /></View>;
  if (chat.status === "missing") return <View style={page}><EmptyState icon="cube-outline" title={CHAT.missing} /></View>;
  if (chat.status === "failed") return <View style={[page, { padding: 16 }]}><ConnectionNotice title={CHAT.loadFailed} onRetry={() => chat.reload()} /></View>;

  const asked = about ? chat.about : null;
  const send = () => {
    // In a browser (the test copy of the app) the picker gives the file itself.
    const file = photo ? photo.file ?? { uri: photo.uri, name: "photo.jpg", type: photo.mimeType ?? "image/jpeg" } : null;
    if (!chat.write({ body: text, file, preview: photo?.uri, product_id: asked?.id })) return;
    setText("");
    setPhoto(null);
    setAbout(false);
  };
  const small = { color: colors.muted, fontSize: 12, marginTop: 4 };
  const bubble = (mine) => ({ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "82%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.lg, backgroundColor: mine ? colors.accentSoft : colors.bgElevated });
  const body = { color: colors.text, fontSize: 16, lineHeight: 22 };
  const picture = { width: 220, height: 220, borderRadius: RADIUS.sm, marginBottom: 6, backgroundColor: colors.surface };
  // Newest first: an upside-down list stays at the last message by itself, also when the keyboard opens.
  const lines = [...chat.outbox.map((item) => ({ waiting: item, id: item.key })).reverse(), ...chat.messages.map((message, n) => ({ message, id: String(message.id), day: dayAbove(chat.messages, n) })).reverse()];

  return (
    <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={headerHeight}>
        {chat.stale ? <Text accessibilityLiveRegion="polite" style={{ color: colors.text, backgroundColor: colors.accentSoft, padding: 12, fontSize: 14 }}>{CHAT.offline}</Text> : null}
        {lines.length === 0 ? (
          <View style={{ flex: 1 }}><EmptyState icon="chatbubble-ellipses-outline" title={CHAT.firstTitle} body={CHAT.firstBody} /></View>
        ) : (
          <FlatList
            inverted
            data={lines}
            keyExtractor={(line) => line.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, gap: 10 }}
            ListFooterComponent={chat.more ? (
              <TouchableOpacity accessibilityRole="button" onPress={() => chat.loadOlder().catch(() => useToastStore.getState().show(CHAT.loadFailed))} style={outlineButtonStyle(colors, { marginBottom: 12 })}>
                <Text style={outlineButtonTextStyle(colors)}>{CHAT.older}</Text>
              </TouchableOpacity>
            ) : null}
            renderItem={({ item: { message, waiting, day } }) => waiting ? (
              <View style={bubble(true)}>
                {waiting.preview ? <Image source={{ uri: waiting.preview }} accessibilityLabel={CHAT.photo} resizeMode="cover" style={picture} /> : null}
                {waiting.body ? <Text style={body} data-own="1">{waiting.body}</Text> : null}
                {waiting.status === "sending" ? <Text style={small}>{CHAT.sending}</Text> : (
                  <>
                    <TouchableOpacity accessibilityRole="button" disabled={Boolean(waiting.error)} onPress={() => void chat.retry(waiting)} style={{ paddingVertical: 6 }}>
                      <Text style={{ color: colors.dangerText, fontSize: 14, fontWeight: "600" }}>{waiting.error || CHAT.notSent}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" onPress={() => chat.drop(waiting.key)} style={{ paddingVertical: 6 }}>
                      <Text style={{ color: colors.text, fontSize: 14 }}>{CHAT.remove}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ) : (
              <View>
                {day ? <Text style={{ color: colors.muted, fontSize: 13, textAlign: "center", marginVertical: 8 }}>{day}</Text> : null}
                <View style={bubble(message.mine)}>
                  {message.product ? (
                    <TouchableOpacity accessibilityRole="link" onPress={() => navigation.push("ProductDetail", { productSlug: message.product.slug })} style={{ paddingBottom: 6 }}>
                      <Text style={{ color: colors.text, fontSize: 14, fontWeight: "600", textDecorationLine: "underline" }} data-own="1">{message.product.name}</Text>
                    </TouchableOpacity>
                  ) : null}
                  {message.file === "photo" ? <Image source={{ uri: `${API_BASE_URL}/api/v1/customer/getMessageFile/${message.id}`, headers: { Authorization: `Bearer ${token}` } }} accessibilityLabel={CHAT.photo} resizeMode="contain" style={picture} /> : null}
                  {message.file === "pdf" ? <Text style={body}>PDF. Open it on our website.</Text> : null}
                  {message.body ? <Text selectable style={body} data-own="1">{message.body}</Text> : null}
                  <Text style={small}>{message.mine ? "" : "Alladin, "}{time(message.created_at)}</Text>
                </View>
              </View>
            )}
          />
        )}

        <View style={{ padding: 12, gap: 8, backgroundColor: colors.bgElevated, borderTopWidth: 1, borderTopColor: colors.border }}>
          {asked ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, color: colors.text, fontSize: 14 }}>About {asked.name}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Not about this product" onPress={() => setAbout(false)} style={{ padding: 8 }}><Ionicons name="close" size={18} color={colors.text} /></TouchableOpacity>
            </View>
          ) : null}
          {photo ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Image source={{ uri: photo.uri }} accessibilityLabel={CHAT.photo} style={{ width: 64, height: 64, borderRadius: RADIUS.sm }} />
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={CHAT.removeFile} onPress={() => setPhoto(null)} style={{ padding: 8 }}><Ionicons name="close" size={18} color={colors.text} /></TouchableOpacity>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={CHAT.attach} onPress={() => void pick()} style={{ width: 44, height: 48, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="image-outline" size={24} color={colors.text} />
            </TouchableOpacity>
            <TextInput accessibilityLabel={CHAT.hint} multiline maxLength={2000} value={text} onChangeText={setText} placeholder={CHAT.hint} placeholderTextColor={colors.muted} style={[inputStyle(colors), { flex: 1, maxHeight: 130 }]} />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={CHAT.send} disabled={!text.trim() && !photo} onPress={send} style={{ width: 48, height: 48, borderRadius: RADIUS.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, opacity: text.trim() || photo ? 1 : 0.5 }}>
              <Ionicons name="send" size={20} color={colors.btnOnPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 16 }}>{CHAT.safe}</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
