import React from "react";
import { ActivityIndicator, Alert, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import ScreenHeader from "../components/shop/ScreenHeader";
import { inputStyle, panelStyle, primaryButtonTextStyle } from "../theme/ui";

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
        <ScreenHeader title="Delete account" />
        <View style={[panelStyle(colors), { marginTop: 8, padding: 16 }]}>
          <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Permanently delete your account</Text>
          <Text style={{ color: colors.muted, marginTop: 8, lineHeight: 20 }}>
            This removes your sign-in, profile, wishlist, and reviews. It is not a temporary deactivation. Enter your password, then confirm to finish.
          </Text>
          <TextInput
            style={[inputStyle(colors), { marginTop: 16 }]}
            placeholder="Password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity
            onPress={submit}
            disabled={busy}
            accessibilityRole="button"
            style={{
              marginTop: 16,
              paddingVertical: 14,
              borderRadius: 6,
              backgroundColor: colors.dangerBg,
              alignItems: "center",
              opacity: busy ? 0.7 : 1,
            }}
          >
            <Text style={[primaryButtonTextStyle(colors), { color: colors.dangerText }]}>
              {busy ? "Deleting…" : "Delete account"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
