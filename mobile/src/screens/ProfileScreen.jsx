import React from "react";
import { Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../components/Text";
import { useHeaderHeight } from "@react-navigation/elements";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import ScreenHeader from "../components/shop/ScreenHeader";
import AccountNav from "../components/shop/AccountNav";
import CountryCodePicker from "../components/shop/CountryCodePicker";
import {
  inputStyle,
  outlineButtonStyle,
  outlineButtonTextStyle,
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
} from "../theme/ui";
import { ACCOUNT } from "@shared/storefrontLabels.js";
import { navigateToDeleteAccount } from "../navigation/getRootNavigation";

export default function ProfileScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "Profile" });
  const user = useUserStore((s) => s.user);
  const headerHeight = useHeaderHeight();
  const { colors } = useAppTheme();

  const [form, setForm] = React.useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    country_code: user?.country_code ?? "+255",
    phone: user?.phone ?? "",
  });
  const [pwd, setPwd] = React.useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [saving, setSaving] = React.useState(false);
  const [pwdLoading, setPwdLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await http.get("/v1/me");
        if (!cancelled && data.user) {
          useUserStore.setState({ user: data.user });
        }
      } catch {
        // keep cached session user
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    setForm({
      name: user?.name ?? "",
      email: user?.email ?? "",
      country_code: user?.country_code ?? "+255",
      phone: user?.phone ?? "",
    });
  }, [user?.name, user?.email, user?.country_code, user?.phone]);

  const patchUser = (u) => {
    useUserStore.setState({ user: u });
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await http.put("/v1/customer/updateProfile", {
        name: form.name,
        email: form.email.trim(),
        country_code: form.country_code,
        phone: form.phone,
      });
      if (data.user) patchUser(data.user);
      Alert.alert("Profile", data.message ?? "Updated");
    } catch (e) {
      Alert.alert("Profile", e?.response?.data?.error ?? "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    setPwdLoading(true);
    try {
      await http.put("/v1/customer/changePassword", {
        current_password: pwd.current_password,
        new_password: pwd.new_password,
        new_password_confirmation: pwd.new_password_confirmation,
      });
      setPwd({ current_password: "", new_password: "", new_password_confirmation: "" });
      Alert.alert("Password", "Password changed");
    } catch (e) {
      Alert.alert("Password", e?.response?.data?.error ?? "Could not change password");
    } finally {
      setPwdLoading(false);
    }
  };

  const field = (extra = {}) => [inputStyle(colors), { marginTop: 10 }, extra];

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader title="Profile" />
          <AccountNav navigation={navigation} />

          <View style={[panelStyle(colors), { marginTop: 8, padding: 16 }]}>
          <Text style={{ fontWeight: "700", color: colors.text, marginBottom: 4 }}>Details</Text>
          <TextInput style={field()} placeholder="Name" placeholderTextColor={colors.muted} value={form.name} onChangeText={(t) => setForm((f) => ({ ...f, name: t }))} />
          <TextInput
            style={field()}
            placeholder="Email"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={form.email}
            onChangeText={(t) => setForm((f) => ({ ...f, email: t }))}
          />
          <CountryCodePicker
            value={form.country_code}
            onChange={(v) => setForm((f) => ({ ...f, country_code: v }))}
            colors={colors}
          />
          <TextInput
            style={field()}
            placeholder="Phone"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(t) => setForm((f) => ({ ...f, phone: t }))}
          />
          <TouchableOpacity
            onPress={() => void saveProfile()}
            disabled={saving}
            style={[primaryButtonStyle(colors), { marginTop: 16, opacity: saving ? 0.7 : 1 }]}
          >
            <Text style={primaryButtonTextStyle(colors)}>{saving ? "Saving…" : "Save profile"}</Text>
          </TouchableOpacity>
          </View>

          <View style={[panelStyle(colors), { marginTop: 16, padding: 16 }]}>
          <Text style={{ fontWeight: "700", color: colors.text, marginBottom: 4 }}>Change password</Text>
          <TextInput
            style={field()}
            placeholder="Current password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={pwd.current_password}
            onChangeText={(t) => setPwd((p) => ({ ...p, current_password: t }))}
          />
          <TextInput
            style={field()}
            placeholder="New password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={pwd.new_password}
            onChangeText={(t) => setPwd((p) => ({ ...p, new_password: t }))}
          />
          <TextInput
            style={field()}
            placeholder="Confirm new password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={pwd.new_password_confirmation}
            onChangeText={(t) => setPwd((p) => ({ ...p, new_password_confirmation: t }))}
          />
          <TouchableOpacity
            onPress={() => void savePassword()}
            disabled={pwdLoading}
            style={[outlineButtonStyle(colors), { marginTop: 16, opacity: pwdLoading ? 0.7 : 1 }]}
          >
            <Text style={outlineButtonTextStyle(colors)}>{pwdLoading ? "Updating…" : "Update password"}</Text>
          </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigateToDeleteAccount(navigation)}
            style={{ marginTop: 20, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: colors.dangerText, fontWeight: "700" }}>Delete account</Text>
          </TouchableOpacity>

          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 }}>
            {ACCOUNT.profileCrossPlatformMobile}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
