import React from "react";
import { Image, ScrollView } from "react-native";
import { Text } from "../Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../hooks/useAppTheme";
import { screenTitleStyle } from "../../theme/ui";
import logoMark from "../../../assets/icon.png";

export default function AuthShell({ title, subtitle, children }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Image source={logoMark} style={{ width: 64, height: 64, borderRadius: 16, alignSelf: "center" }} accessibilityIgnoresInvertColors />
        <Text style={[screenTitleStyle(colors), { textAlign: "center", marginTop: 18 }]}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted, textAlign: "center", fontSize: 15, lineHeight: 21, marginTop: 6 }}>{subtitle}</Text> : null}
        <Text style={{ height: 24 }} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
