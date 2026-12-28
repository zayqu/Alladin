import React from "react";
import { KeyboardAvoidingView, Platform, TouchableOpacity } from "react-native";
import { Text } from "../../components/Text";
import { useHeaderHeight } from "@react-navigation/elements";
import { useUserStore } from "../../stores/userStore";
import { useCartStore } from "../../stores/cartStore";
import { useCurrencyStore } from "../../stores/currencyStore";
import { dialCodeFromCountryId } from "../../constants/countryCodes";
import { useAppTheme } from "../../hooks/useAppTheme";
import Field from "../../components/shop/Field";
import AuthShell from "../../components/shop/AuthShell";
import CountryCodePicker from "../../components/shop/CountryCodePicker";
import AuthFormAlert, { AuthAlertRegisterLink } from "../../components/shop/AuthFormAlert";
import { outlineButtonStyle, outlineButtonTextStyle, primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { getAuthErrorMessage, isAccountNotFound, isWrongPassword } from "../../utils/authError";
import { finishAuth } from "../../navigation/finishAuth";
import { AUTH } from "@shared/storefrontLabels.js";

export default function LoginScreen({ navigation, route }) {
  const signInSync = useUserStore((s) => s.signIn);
  const headerHeight = useHeaderHeight();
  const [chosenCode, setCc] = React.useState("");
  const localCountry = useCurrencyStore((s) => s.country);
  const country_code = chosenCode || dialCodeFromCountryId(localCountry ?? "");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [byPhone, setByPhone] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);
  const { colors } = useAppTheme();
  // On the way to checkout, say so and show that nothing chosen is lost.
  const checkingOut = route.params?.next === "Checkout";
  const cartItems = useCartStore((s) => s.items);
  const pieces = (route.params?.checkoutParams?.buyNow ?? cartItems).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const title = checkingOut ? AUTH.checkoutTitle : "Sign in to Alladin";

  const clearError = () => {
    setError("");
    setErrorHint(null);
  };

  const submit = async () => {
    clearError();
    if (byPhone && !country_code) return setError(AUTH.chooseCountry);
    setBusy(true);
    try {
      const result = await signInSync({ ...(byPhone ? { country_code, phone } : { email }), password });
      if (!result.ok) {
        const err = result.error;
        setError(getAuthErrorMessage(err, "Sign in failed. Please try again."));
        if (isAccountNotFound(err)) {
          setErrorHint(
            <AuthAlertRegisterLink navigation={navigation} colors={colors} params={route.params} />
          );
        } else if (isWrongPassword(err)) {
          setErrorHint(
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>
              Don’t remember it?{" "}
              <Text
                onPress={() => navigation.navigate("ForgotPassword")}
                style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}
              >
                Reset your password
              </Text>
            </Text>
          );
        }
        return;
      }
      finishAuth(navigation, route.params);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    const outline = outlineButtonStyle(colors, { backgroundColor: colors.bgElevated });
    return (
      <AuthShell title={title} subtitle={checkingOut ? AUTH.checkoutSubtitle(pieces) : AUTH.loginSubtitle}>
        {[[AUTH.byEmail, false], [AUTH.byPhone, true]].map(([label, usePhone]) => (
          <TouchableOpacity key={label} accessibilityRole="button" onPress={() => { setByPhone(usePhone); setOpen(true); }} style={[outline, usePhone && { marginTop: 12 }]}>
            <Text style={outlineButtonTextStyle(colors)}>{label}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate("Register", route.params)} style={[outline, { marginTop: 12 }]}>
          <Text style={outlineButtonTextStyle(colors)}>Create an account</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("Tabs"))} style={{ marginTop: 8, paddingVertical: 14 }}>
          <Text style={{ color: colors.text, textAlign: "center", fontWeight: "600", fontSize: 16 }}>{checkingOut ? "Back" : "Continue browsing"}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="link" onPress={() => navigation.navigate("PrivacyPolicy")} style={{ marginTop: "auto", paddingVertical: 14 }}>
          <Text style={{ color: colors.muted, textAlign: "center", fontSize: 13, textDecorationLine: "underline" }}>Privacy Policy</Text>
        </TouchableOpacity>
      </AuthShell>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
    >
      <AuthShell title={title}>
        {error || errorHint ? (
          <AuthFormAlert message={error} colors={colors}>
            {errorHint}
          </AuthFormAlert>
        ) : null}

        {!byPhone ? (
          <Field
            label="Email"
            colors={colors}
            value={email}
            onChangeText={(v) => {
              clearError();
              setEmail(v);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            autoFocus
          />
        ) : (
          <>
        <Text style={{ color: colors.muted, fontSize: 14, marginTop: 14, marginBottom: 6 }}>Country</Text>
        <CountryCodePicker
          value={country_code}
          onChange={(v) => {
            clearError();
            setCc(v);
          }}
          colors={colors}
        />
        <Field
          label="Phone number"
          colors={colors}
          value={phone}
          onChangeText={(v) => {
            clearError();
            setPhone(v.replace(/[^\d\s\-()+]/g, ""));
          }}
          keyboardType="phone-pad"
        />
          </>
        )}
        <Field
          label="Password"
          colors={colors}
          value={password}
          onChangeText={(v) => {
            clearError();
            setPassword(v);
          }}
          secureTextEntry
        />

        <TouchableOpacity
          onPress={submit}
          disabled={busy}
          style={primaryButtonStyle(colors, { marginTop: 22, opacity: busy ? 0.7 : 1 })}
        >
          <Text style={primaryButtonTextStyle(colors)}>{busy ? "Signing in…" : "Sign in"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("ForgotPassword")}
          style={{ marginTop: 12, paddingVertical: 10 }}
        >
          <Text style={{ color: colors.muted, textAlign: "center", fontWeight: "600" }}>Forgot password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            clearError();
            setByPhone(!byPhone);
          }}
          style={outlineButtonStyle(colors, { marginTop: 8 })}
        >
          <Text style={outlineButtonTextStyle(colors)}>{byPhone ? "Use email instead" : "Use phone number instead"}</Text>
        </TouchableOpacity>
      </AuthShell>
    </KeyboardAvoidingView>
  );
}
