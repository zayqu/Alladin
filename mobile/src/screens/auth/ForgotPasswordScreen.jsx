import React from "react";
import { KeyboardAvoidingView, Platform, TouchableOpacity } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import http from "../../api/http";
import { Text } from "../../components/Text";
import Field from "../../components/shop/Field";
import AuthShell from "../../components/shop/AuthShell";
import AuthFormAlert from "../../components/shop/AuthFormAlert";
import { useAppTheme } from "../../hooks/useAppTheme";
import { primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";

export default function ForgotPasswordScreen({ navigation }) {
  const headerHeight = useHeaderHeight();
  const { colors } = useAppTheme();
  const [email, setEmail] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter the email address on your account.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      // The answer is the same whether or not the email has an account.
      await http.post("/v1/forgotPassword", { email: email.trim() });
      setSent(true);
    } catch (e) {
      setError(e?.response?.status === 429 ? "Too many tries. Wait a minute, then try again." : "Couldn’t send. Check your connection and try again.");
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
      <AuthShell
        title={sent ? "Check your email" : "Forgot your password?"}
        subtitle={
          sent
            ? `If ${email.trim()} has an account, a link to set a new password is on its way. Look in spam too.`
            : "Enter the email on your account. We’ll send a link to set a new password."
        }
      >
        {sent ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={primaryButtonStyle(colors)}>
            <Text style={primaryButtonTextStyle(colors)}>Back to sign in</Text>
          </TouchableOpacity>
        ) : (
          <>
            {error ? <AuthFormAlert message={error} colors={colors} /> : null}
            <Field
              label="Email"
              colors={colors}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoFocus
              returnKeyType="send"
              onSubmitEditing={() => void submit()}
            />
            <TouchableOpacity onPress={() => void submit()} disabled={busy} style={primaryButtonStyle(colors, { marginTop: 22, opacity: busy ? 0.7 : 1 })}>
              <Text style={primaryButtonTextStyle(colors)}>{busy ? "Sending…" : "Send link"}</Text>
            </TouchableOpacity>
          </>
        )}
      </AuthShell>
    </KeyboardAvoidingView>
  );
}
