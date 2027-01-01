import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "../stores/userStore";
import { useUnread } from "../hooks/useUnread";
import { useAppTheme } from "../hooks/useAppTheme";
import { ListRows } from "../components/shop/Rows";
import ScreenHeader from "../components/shop/ScreenHeader";
import { primaryButtonStyle, primaryButtonTextStyle, screenSubtitleStyle, outlineButtonStyle, outlineButtonTextStyle } from "../theme/ui";
import { ACCOUNT_GUEST, APPEARANCE, getAppearanceHint } from "@shared/storefrontLabels.js";
import { NOTICES } from "@shared/notices.js";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import {
  navigateToLogin,
  navigateToOrders,
  navigateToPrivacyPolicy,
  navigateToDeleteAccount,
  navigateToProfile,
  navigateToRegister,
  navigateToStack,
  navigateToWishlist,
} from "../navigation/getRootNavigation";
import { useLanguage } from "../i18n/language";
import { LANGUAGES, languageName } from "@shared/i18n/languages.js";
import CurrencyPickerModal from "../components/CurrencyPickerModal";
import { useStoreThemeStore } from "../stores/storeThemeStore";

function ThemeChip({ label, selected, onPress, colors }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? `${colors.accent}18` : colors.surface,
      }}
    >
      <Text
        style={{
          fontWeight: "700",
          fontSize: 13,
          color: colors.text,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function AccountScreen({ navigation }) {
  const brand = useStoreThemeStore((s) => s.brand);
  const token = useUserStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const { code, choose } = useLanguage();
  const [speaking, setSpeaking] = React.useState(false);
  const signOut = useUserStore((s) => s.signOut);
  const { colors, mode, setMode, isDark } = useAppTheme();

  const palette = { ...colors, isDark };
  const unread = useUnread();
  const bottomPad = useTabScreenPadding(16);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: bottomPad }}>
        <ScreenHeader title="Account" subtitle={token ? [user?.name, user?.phone].filter(Boolean).join(" · ") : undefined} />

        <View style={{ paddingHorizontal: 16 }}>
        {!token ? (
          <>
            <Text style={[screenSubtitleStyle(colors), { marginTop: 4 }]}>
              {ACCOUNT_GUEST.signInPrompt}
            </Text>
            <TouchableOpacity
              onPress={() => navigateToLogin(navigation, { next: "Account" })}
              style={[primaryButtonStyle(colors), { marginTop: 24 }]}
            >
              <Text style={primaryButtonTextStyle(colors)}>Sign in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigateToRegister(navigation, { next: "Account" })}
              style={{ marginTop: 14, alignItems: "center", paddingVertical: 12 }}
            >
              <Text style={{ color: colors.text, fontWeight: "600" }}>Create account</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <ListRows
              colors={colors}
              style={{ marginTop: 12 }}
              rows={[
                { icon: "cube-outline", title: "My orders", onPress: () => navigateToOrders(navigation) },
                { icon: "notifications-outline", title: NOTICES.title, hint: unread.notices ? `${unread.notices} new` : undefined, onPress: () => navigateToStack(navigation, "Notifications") },
                { icon: "pricetags-outline", title: "Price requests", onPress: () => navigateToStack(navigation, "Requests") },
                { icon: "chatbubble-ellipses-outline", title: "Messages", hint: unread.messages ? `${unread.messages} new` : undefined, onPress: () => navigateToStack(navigation, "Messages") },
                { icon: "heart-outline", title: "Wishlist", onPress: () => navigateToWishlist(navigation) },
                { icon: "person-outline", title: "Profile and password", onPress: () => navigateToProfile(navigation) },
              ]}
            />
          </>
        )}

        <View style={{ marginTop: 28 }}>
          <ListRows colors={colors} style={{ marginBottom: 28 }} rows={[{ icon: "globe-outline", title: "Language", hint: languageName(code), onPress: () => setSpeaking(true) }]} />
          <CurrencyPickerModal
            visible={speaking}
            onClose={() => setSpeaking(false)}
            title="Language"
            hint={null}
            currencies={LANGUAGES.map((l) => ({ id: l.code, name: l.name, english: l.english }))}
            selectedId={code}
            onSelect={choose}
          />
          <Text style={{ fontSize: 17, fontWeight: "600", color: colors.text, marginBottom: 10 }}>
            {APPEARANCE.title}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <ThemeChip label={APPEARANCE.system} selected={mode === "system"} onPress={() => void setMode("system")} colors={palette} />
            <ThemeChip label={APPEARANCE.light} selected={mode === "light"} onPress={() => void setMode("light")} colors={palette} />
            <ThemeChip label={APPEARANCE.dark} selected={mode === "dark"} onPress={() => void setMode("dark")} colors={palette} />
          </View>
          <Text style={{ color: colors.muted, marginTop: 10, fontSize: 12, lineHeight: 18 }}>
            {getAppearanceHint(mode, isDark)}
          </Text>
        </View>

        <ListRows
          colors={colors}
          style={{ marginTop: 28 }}
          rows={[
            { icon: "help-circle-outline", title: "Help", onPress: () => navigateToStack(navigation, "Help") },
            ...(brand.has_returns_policy ? [{ icon: "return-down-back-outline", title: "Returns", onPress: () => navigateToStack(navigation, "ReturnsPolicy") }] : []),
            ...(brand.has_terms ? [{ icon: "reader-outline", title: "Terms of service", onPress: () => navigateToStack(navigation, "Terms") }] : []),
            { icon: "document-text-outline", title: "Privacy policy", onPress: () => navigateToPrivacyPolicy(navigation) },
            ...(token ? [{ icon: "trash-outline", title: "Delete account", danger: true, onPress: () => navigateToDeleteAccount(navigation) }] : []),
          ]}
        />
        {token ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => void signOut()} style={outlineButtonStyle(colors, { marginTop: 20 })}>
            <Text style={outlineButtonTextStyle(colors)}>Sign out</Text>
          </TouchableOpacity>
        ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
