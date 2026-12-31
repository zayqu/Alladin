import React from "react";
import { ActivityIndicator, FlatList, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { navigateToConversation } from "../navigation/getRootNavigation";
import { panelStyle, tintButtonStyle, outlineButtonTextStyle } from "../theme/ui";
import { CHAT, previewText, shortTime } from "@shared/messages.js";
import { connectionProblem } from "@shared/connection.js";

/** All conversations of the customer with the shop. */
export default function MessagesScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "Messages" });
  const { colors } = useAppTheme();
  const [rows, setRows] = React.useState(null);
  const [failed, setFailed] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const { data } = await http.get("/v1/customer/getConversations", { timeout: 20_000 });
      setRows(data.conversations);
      setFailed(false);
    } catch (error) {
      setFailed(connectionProblem(error));
    }
  }, []);
  useFocusEffect(React.useCallback(() => { if (authed) void load(); }, [authed, load]));

  const page = { flex: 1, backgroundColor: colors.bg };
  if (!authed || (rows === null && !failed)) {
    return <SafeAreaView style={[page, { justifyContent: "center" }]} edges={["bottom", "left", "right"]}><ActivityIndicator color={colors.accent} /></SafeAreaView>;
  }
  return (
    <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
      <FlatList
        data={rows ?? []}
        keyExtractor={(row) => row.topic}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={failed && rows ? <ConnectionNotice reason={failed} compact title={CHAT.loadFailed} onRetry={() => load()} style={{ marginBottom: 12 }} /> : null}
        ListEmptyComponent={failed
          ? <ConnectionNotice reason={failed} title={CHAT.loadFailed} onRetry={() => load()} />
          : <EmptyState icon="chatbubble-ellipses-outline" title={CHAT.emptyTitle} body={CHAT.emptyBody} action={CHAT.start} onAction={() => navigateToConversation(navigation)} />}
        ListFooterComponent={rows?.length && !rows.some((row) => row.topic === "general") ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation)} style={tintButtonStyle(colors, { marginTop: 16 })}>
            <Text style={outlineButtonTextStyle(colors)}>{CHAT.start}</Text>
          </TouchableOpacity>
        ) : null}
        renderItem={({ item }) => (
          <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation, { topic: item.topic })} style={panelStyle(colors, { padding: 16, flexDirection: "row", alignItems: "center", gap: 12 })}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: "600" }}>{item.topic === "general" ? CHAT.general : item.request_number ? CHAT.request(item.request_number) : CHAT.order(item.order_number)}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{shortTime(item.last_message_at)}</Text>
              </View>
              <Text numberOfLines={1} style={{ color: item.unread ? colors.text : colors.muted, fontWeight: item.unread ? "600" : "400", fontSize: 15, marginTop: 3 }}>{previewText(item)}</Text>
            </View>
            {item.unread ? (
              <View accessibilityLabel={`${item.unread} new`} style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent }}>
                <Text style={{ color: colors.btnOnPrimary, fontSize: 12, fontWeight: "700" }}>{item.unread}</Text>
              </View>
            ) : <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
