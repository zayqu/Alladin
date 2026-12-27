import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import PushPermission from "../components/shop/PushPermission";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";
import { EMAIL_CHOICES, makeUseNoticeSettings } from "@shared/noticeSettings.js";
import { NOTICES } from "@shared/notices.js";

const useNoticeSettings = makeUseNoticeSettings(React, http, "/v1");

/** Phone notifications, and which emails the customer gets. */
export default function NoticeSettingsScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "NoticeSettings" });
  const { colors } = useAppTheme();
  const { status, settings, saved, load, change, save } = useNoticeSettings(authed);
  const body = { color: colors.text, fontSize: 15, lineHeight: 21 };
  const muted = { color: colors.muted, fontSize: 14, lineHeight: 20 };
  const strong = { color: colors.text, fontSize: 16, fontWeight: "600" };
  const page = { flex: 1, backgroundColor: colors.bg };

  if (!authed || status === "loading") return <View style={[page, { justifyContent: "center" }]}><ActivityIndicator color={colors.accent} /></View>;
  if (status === "failed") return <View style={[page, { padding: 16 }]}><ConnectionNotice title={NOTICES.loadFailed} onRetry={() => void load()} /></View>;
  return (
    <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}>
        <PushPermission />
        <View style={panelStyle(colors, { padding: 16, gap: 4 })}>
          <Text style={strong}>{NOTICES.always}</Text>
          <Text style={body}>{NOTICES.alwaysBody}</Text>
        </View>
        <View style={panelStyle(colors, { padding: 16, gap: 14 })}>
          <Text style={muted}>{settings.email || NOTICES.noEmail}</Text>
          {EMAIL_CHOICES.map(([name, title, hint]) => (
            <TouchableOpacity key={name} accessibilityRole="checkbox" accessibilityState={{ checked: settings[name] }} onPress={() => change(name, !settings[name])} style={{ flexDirection: "row", gap: 12 }}>
              <Ionicons name={settings[name] ? "checkbox" : "square-outline"} size={24} color={settings[name] ? colors.accent : colors.muted} />
              <View style={{ flex: 1 }}><Text style={strong}>{title}</Text><Text style={muted}>{hint}</Text></View>
            </TouchableOpacity>
          ))}
        </View>
        {saved === "failed" ? <Text accessibilityRole="alert" style={[body, { color: colors.dangerText }]}>{NOTICES.saveFailed}</Text> : null}
        <TouchableOpacity accessibilityRole="button" disabled={saved === "saving"} onPress={() => void save()} style={primaryButtonStyle(colors, { minHeight: 50, opacity: saved === "saving" ? 0.6 : 1 })}>
          <Text style={primaryButtonTextStyle(colors)}>{saved === "saving" ? NOTICES.saving : saved === "saved" ? NOTICES.savedNow : NOTICES.save}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
