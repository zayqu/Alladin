import React from "react";
import { ActivityIndicator, RefreshControl, SectionList, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text } from "../components/Text";
import Chip from "../components/shop/Chip";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import PushPermission from "../components/shop/PushPermission";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { useUserStore } from "../stores/userStore";
import { outlineButtonStyle, outlineButtonTextStyle, panelStyle, sectionTitleStyle } from "../theme/ui";
import { shortTime } from "@shared/messages.js";
import { NOTICES, NOTICE_GROUPS, mergeOlder, newestNotice, noticeRows, noticeScreen, noticeSections } from "@shared/notices.js";
import { connectionProblem } from "@shared/connection.js";
import { dateLocale } from "@shared/i18n/translate.js";

const ICON = { orders: "cube-outline", requests: "pricetags-outline", messages: "chatbubble-ellipses-outline" };
const STORAGE_KEY = "alladin_notices";

/** Everything that happened, with what still needs an answer first. Without internet it shows the last known list. */
export default function NotificationsScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "Notifications" });
  const userId = useUserStore((s) => s.user?.id);
  const { colors } = useAppTheme();
  const [data, setData] = React.useState(null);
  /** When the list on the screen is an old one. */
  const [savedAt, setSavedAt] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [group, setGroup] = React.useState("");

  const load = React.useCallback(async () => {
    setBusy(true);
    try {
      const { data: fresh } = await http.get("/v1/customer/getNotices", { timeout: 20_000 });
      setData(fresh);
      setFailed(false);
      setSavedAt(null);
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, at: Date.now(), data: fresh })).catch(() => {});
      const newest = newestNotice(fresh);
      if (newest && fresh.notices.some((n) => n.new)) void http.post("/v1/customer/readNotices", { id: newest }).catch(() => {});
    } catch (error) {
      setFailed(connectionProblem(error));
      try {
        const kept = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY));
        if (kept?.userId === userId) {
          setData((now) => now ?? kept.data);
          setSavedAt((now) => now ?? kept.at);
        }
      } catch {
        /* nothing kept */
      }
    }
    setBusy(false);
  }, [userId]);
  useFocusEffect(React.useCallback(() => { if (authed) void load(); }, [authed, load]));

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={NOTICES.settings} onPress={() => navigation.navigate("NoticeSettings")} style={{ padding: 10 }}>
          <Ionicons name="settings-outline" size={21} color={colors.text} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, colors.text]);

  const older = async () => {
    try {
      const { data: more } = await http.get("/v1/customer/getNotices", { params: { before: data.notices.at(-1).id }, timeout: 20_000 });
      setData((now) => mergeOlder(now, more));
    } catch (error) {
      setFailed(connectionProblem(error));
    }
  };

  const page = { flex: 1, backgroundColor: colors.bg };
  if (!authed || (data === null && !failed)) return <View style={[page, { justifyContent: "center" }]}><ActivityIndicator color={colors.accent} /></View>;
  const rows = noticeRows(data);
  const time = savedAt ? new Date(savedAt).toLocaleString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
      <SectionList
        sections={noticeSections(rows, group)}
        keyExtractor={(row) => row.key}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={busy && data !== null} onRefresh={() => void load()} tintColor={colors.accent} colors={[colors.accent]} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderSectionHeader={({ section }) => <Text accessibilityRole="header" style={sectionTitleStyle(colors, { marginTop: 18, marginBottom: 10 })}>{section.title}</Text>}
        ListHeaderComponent={(
          <View style={{ gap: 14 }}>
            {failed && data ? <ConnectionNotice reason={failed} compact title={NOTICES.loadFailed} body={time ? NOTICES.saved(time) : undefined} busy={busy} onRetry={() => load()} /> : null}
            {data ? <PushPermission quiet /> : null}
            {rows.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{NOTICE_GROUPS.map(([value, label]) => <Chip key={value} label={label} active={group === value} onPress={() => setGroup(value)} />)}</View> : null}
          </View>
        )}
        ListEmptyComponent={data === null
          ? <ConnectionNotice reason={failed} title={NOTICES.loadFailed} busy={busy} onRetry={() => load()} />
          : rows.length
            ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40, fontSize: 15 }}>{NOTICES.emptyGroup}</Text>
            : <EmptyState icon="notifications-outline" title={NOTICES.emptyTitle} body={NOTICES.emptyBody} />}
        ListFooterComponent={data?.more ? <TouchableOpacity accessibilityRole="button" onPress={() => void older()} style={outlineButtonStyle(colors, { marginTop: 16 })}><Text style={outlineButtonTextStyle(colors)}>{NOTICES.older}</Text></TouchableOpacity> : null}
        renderItem={({ item }) => (
          <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate(...noticeScreen(item.target))} style={panelStyle(colors, { padding: 14, flexDirection: "row", gap: 12 })}>
            <Ionicons name={ICON[item.group]} size={22} color={colors.text} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Text style={{ flex: 1, color: colors.text, fontSize: 16, lineHeight: 21, fontWeight: item.new ? "600" : "400" }}>{item.title}</Text>
                <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>{shortTime(item.created_at)}</Text>
                {item.new ? <View accessibilityLabel={NOTICES.newLabel} style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: colors.accent }} /> : null}
              </View>
              <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 19, marginTop: 2 }}>{[item.about, item.body].filter(Boolean).join(" · ")}</Text>
              {item.changed ? <Text style={{ color: colors.muted, fontSize: 14, marginTop: 4 }}>{item.changed}</Text> : null}
              {item.action ? <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600", textDecorationLine: "underline", marginTop: 6 }}>{item.action}</Text> : null}
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
