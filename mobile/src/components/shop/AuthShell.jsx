import React from "react";
import { Image, ScrollView, View } from "react-native";
import { Text } from "../Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreThemeStore } from "../../stores/storeThemeStore";
import { useAppTheme } from "../../hooks/useAppTheme";
import { panelStyle, screenSubtitleStyle, screenTitleStyle } from "../../theme/ui";
import ThemeToggleButton from "./ThemeToggleButton";
import logoMark from "../../../assets/icon.png";

export default function AuthShell({ title, subtitle, children }) {
  const brand = useStoreThemeStore((s) => s.brand);
  const { colors } = useAppTheme();
  const storeName = brand?.store_name || "ALLADIN";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <Image source={logoMark} style={{ width: 48, height: 48, borderRadius: 8 }} accessibilityIgnoresInvertColors />
            <Text style={{ fontSize: 22, fontWeight: "800", color: colors.text, flex: 1 }} numberOfLines={1}>
              {storeName}
            </Text>
          </View>
          <ThemeToggleButton colors={colors} />
        </View>
        <Text style={screenTitleStyle(colors)}>{title}</Text>
        {subtitle ? <Text style={screenSubtitleStyle(colors)}>{subtitle}</Text> : null}
        <View style={[panelStyle(colors), { marginTop: 20, padding: 16 }]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
