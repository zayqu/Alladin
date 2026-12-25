import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import ScreenHeader from "../components/shop/ScreenHeader";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, screenSubtitleStyle } from "../theme/ui";
import { ACCOUNT_GUEST, APPEARANCE, getAppearanceHint } from "@shared/storefrontLabels.js";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import {
  navigateToLogin,
  navigateToOrders,
  navigateToPrivacyPolicy,
  navigateToDeleteAccount,
  navigateToProfile,
  navigateToRegister,
  navigateToWishlist,
} from "../navigation/getRootNavigation";

function ThemeChip({ label, selected, onPress, colors }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 6,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? `${colors.accent}18` : colors.surface,
      }}
    >
      <Text
        style={{
          fontWeight: "700",
          fontSize: 13,
          color: selected ? colors.accent : colors.text,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function AccountScreen({ navigation }) {
  const token = useUserStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const signOut = useUserStore((s) => s.signOut);
  const { colors, mode, setMode, isDark } = useAppTheme();

  const palette = { ...colors, isDark };
  const bottomPad = useTabScreenPadding(16);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottomPad }}>
        <ScreenHeader title="Account" />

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
              <Text style={{ color: colors.accent, fontWeight: "700" }}>Create account</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={{ color: colors.muted, marginTop: 8 }}>
              Signed in as <Text style={{ color: colors.text }}>{user?.name}</Text>
            </Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.phone}</Text>

            <View style={[panelStyle(colors), { marginTop: 20, overflow: "hidden" }]}>
              {[
                ["Orders", "My orders"],
                ["Wishlist", "Wishlist"],
                ["Profile", "Profile & password"],
                ["DeleteAccount", "Delete account"],
              ].map(([screen, label], i, arr) => (
                <TouchableOpacity
                  key={screen}
                  onPress={() => {
                    if (screen === "Orders") navigateToOrders(navigation);
                    else if (screen === "Wishlist") navigateToWishlist(navigation);
                    else if (screen === "Profile") navigateToProfile(navigation);
                    else if (screen === "DeleteAccount") navigateToDeleteAccount(navigation);
                  }}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderBottomWidth: i < arr.length - 1 ? StyleSheet.hairlineWidth : 0,
                    borderBottomColor: colors.border,
                  }}
                >
                  <Text style={{ color: screen === "DeleteAccount" ? colors.dangerText : colors.text, fontWeight: "600" }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={async () => {
                await signOut();
              }}
              style={{
                marginTop: 20,
                paddingVertical: 14,
                borderRadius: 6,
                backgroundColor: colors.dangerBg,
                alignItems: "center",
              }}
            >
              <Text style={{ color: colors.dangerText, fontWeight: "700" }}>Sign out</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ marginTop: 28 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.muted, marginBottom: 10, letterSpacing: 0.5 }}>
            {APPEARANCE.title.toUpperCase()}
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

        <TouchableOpacity onPress={() => navigateToPrivacyPolicy(navigation)} style={{ marginTop: 24, paddingVertical: 8 }}>
          <Text style={{ color: colors.muted, fontSize: 13, textDecorationLine: "underline" }}>Privacy Policy</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
