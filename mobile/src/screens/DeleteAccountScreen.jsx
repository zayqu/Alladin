import React from "react";
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Field from "../components/shop/Field";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, screenTitleStyle } from "../theme/ui";

export default function DeleteAccountScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "DeleteAccount" });
  const signOut = useUserStore((s) => s.signOut);
  const { colors } = useAppTheme();
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const submit = () => {
    if (!password) {
      Alert.alert("Delete account", "Enter your password to confirm.");
      return;
    }

    Alert.alert(
      "Delete account permanently?",
      "This deletes your account and personal profile. You will be signed out and cannot undo this. Orders already placed stay with the store so they can be fulfilled.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: () => void confirmDelete(),
        },
      ]
    );
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const { data } = await http.post("/v1/customer/deleteAccount", { password });
      await signOut();
      Alert.alert("Account deleted", data?.message ?? "Your account has been permanently deleted.", [
        {
          text: "OK",
          onPress: () => navigation.navigate("Tabs", { screen: "AccountTab" }),
        },
      ]);
    } catch (e) {
      Alert.alert("Delete account", e?.response?.data?.error ?? "Could not delete account");
    } finally {
      setBusy(false);
    }
  };

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <View style={{ padding: 16 }}>
        <Text style={screenTitleStyle(colors)}>Delete your account?</Text>
        <Text style={{ color: colors.muted, marginTop: 8, fontSize: 15, lineHeight: 21 }}>This is permanent. We remove:</Text>
        <View style={panelStyle(colors, { marginTop: 14, paddingHorizontal: 16 })}>
          {["Your sign-in and profile", "Your wishlist", "Your reviews"].map((label, i) => (
            <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}>
              <Ionicons name="close-circle-outline" size={20} color={colors.dangerText} />
              <Text style={{ color: colors.text, fontSize: 15 }}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={{ color: colors.muted, marginTop: 12, fontSize: 14, lineHeight: 20 }}>Orders you already placed stay with us so we can finish them.</Text>
        <Field label="Enter your password to confirm" colors={colors} secureTextEntry autoCapitalize="none" value={password} onChangeText={setPassword} />
        <TouchableOpacity onPress={submit} disabled={busy} accessibilityRole="button" style={primaryButtonStyle(colors, { marginTop: 20, backgroundColor: "#dc2626", opacity: busy ? 0.7 : 1 })}>
          <Text style={[primaryButtonTextStyle(colors), { color: "#ffffff" }]}>{busy ? "Deleting…" : "Delete account"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>Keep my account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
