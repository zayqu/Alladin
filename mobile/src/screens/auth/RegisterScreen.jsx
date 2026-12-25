import React from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../../components/Text";
import { Ionicons } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useUserStore } from "../../stores/userStore";
import { useCurrencyStore } from "../../stores/currencyStore";
import { dialCodeFromCountryId } from "../../constants/countryCodes";
import { useAppTheme } from "../../hooks/useAppTheme";
import AuthShell from "../../components/shop/AuthShell";
import CountryCodePicker from "../../components/shop/CountryCodePicker";
import AuthFormAlert from "../../components/shop/AuthFormAlert";
import { inputStyle, primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { getAuthErrorMessage, isPhoneAlreadyRegistered } from "../../utils/authError";
import { AUTH, PRIVACY } from "@shared/storefrontLabels.js";
import { usePrivacyPolicyStore } from "../../stores/privacyPolicyStore";

export default function RegisterScreen({ navigation, route }) {
  const signUp = useUserStore((s) => s.signUp);
  const headerHeight = useHeaderHeight();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [chosenCode, setCc] = React.useState("");
  const localCountry = useCurrencyStore((s) => s.country);
  const country_code = chosenCode || dialCodeFromCountryId(localCountry ?? "TZ");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const { colors } = useAppTheme();
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const policyPublished = Number(policy?.version ?? 0) > 0;

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  const clearError = () => {
    setError("");
    setErrorHint(null);
  };

  const submit = async () => {
    clearError();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (policyPublished && !policyAccepted) {
      setError(PRIVACY.registerRequired);
      return;
    }

    setBusy(true);
    try {
      const result = await signUp({
        name,
        email: email.trim(),
        country_code,
        phone,
        password,
        privacy_policy_accepted: policyAccepted,
      });
      if (!result.ok) {
        const err = result.error;
        setError(getAuthErrorMessage(err, "Could not create your account. Please try again."));
        if (isPhoneAlreadyRegistered(err)) {
          setErrorHint(
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>
              You already have an account with this number.{" "}
              <Text
                onPress={() => navigation.navigate("Login", route.params)}
                style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}
              >
                Go to sign in
              </Text>
            </Text>
          );
        }
        return;
      }

      const next = route.params?.next;
      const checkoutParams = route.params?.checkoutParams;
      if (next === "Checkout") {
        navigation.replace("Checkout", checkoutParams ?? {});
        return;
      }
      if (next === "Orders" || next === "Wishlist" || next === "Profile" || next === "DeleteAccount") {
        navigation.replace(next);
        return;
      }
      navigation.navigate("Tabs");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
    >
      <AuthShell title="Create account" subtitle={AUTH.registerSubtitle}>
        {error || errorHint ? (
          <AuthFormAlert message={error} colors={colors}>
            {errorHint}
          </AuthFormAlert>
        ) : null}

        <TextInput
          value={name}
          onChangeText={(v) => {
            clearError();
            setName(v);
          }}
          placeholder="Full name"
          placeholderTextColor={colors.muted}
          style={[inputStyle(colors), { marginBottom: 12 }]}
        />
        <TextInput
          value={email}
          onChangeText={(v) => {
            clearError();
            setEmail(v);
          }}
          placeholder="Email"
          placeholderTextColor={colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          style={[inputStyle(colors), { marginBottom: 12 }]}
        />
        <CountryCodePicker
          value={country_code}
          onChange={(v) => {
            clearError();
            setCc(v);
          }}
          colors={colors}
        />
        <TextInput
          value={phone}
          onChangeText={(v) => {
            clearError();
            setPhone(v.replace(/[^\d\s\-()+]/g, ""));
          }}
          placeholder="Phone number"
          placeholderTextColor={colors.muted}
          keyboardType="phone-pad"
          style={[inputStyle(colors), { marginBottom: 12 }]}
        />
        <TextInput
          value={password}
          onChangeText={(v) => {
            clearError();
            setPassword(v);
          }}
          placeholder="Password (min 6)"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={[inputStyle(colors), { marginBottom: 12 }]}
        />
        <TextInput
          value={confirmPassword}
          onChangeText={(v) => {
            clearError();
            setConfirmPassword(v);
          }}
          placeholder="Confirm password"
          placeholderTextColor={colors.muted}
          secureTextEntry
          style={[inputStyle(colors), { marginBottom: 16 }]}
        />

        {policyPublished ? (
          <TouchableOpacity
            onPress={() => {
              clearError();
              setPolicyAccepted((v) => !v);
            }}
            style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 16 }}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 5,
                borderWidth: StyleSheet.hairlineWidth * 2,
                borderColor: policyAccepted ? colors.accent : colors.border,
                backgroundColor: policyAccepted ? colors.accent : "transparent",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 1,
              }}
            >
              {policyAccepted ? <Ionicons name="checkmark" size={15} color={colors.btnOnPrimary ?? "#fff"} /> : null}
            </View>
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, flex: 1 }}>
              {PRIVACY.registerCheckbox}{" "}
              <Text
                onPress={() => navigation.navigate("PrivacyPolicy")}
                style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}
              >
                {PRIVACY.policyLinkLabel}
              </Text>
              .
            </Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={submit}
          disabled={busy}
          style={[primaryButtonStyle(colors), { opacity: busy ? 0.7 : 1 }]}
        >
          <Text style={primaryButtonTextStyle(colors)}>{busy ? "Creating…" : "Sign up"}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("Login", route.params)} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.text, textAlign: "center", fontWeight: "600" }}>Already have an account?</Text>
        </TouchableOpacity>
      </AuthShell>
    </KeyboardAvoidingView>
  );
}
