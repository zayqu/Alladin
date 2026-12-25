import { navigateToLogin, navigateToRegister } from "../../navigation/getRootNavigation";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../Text";

/** Inline feedback on login / register forms (mirrors web AuthFormAlert). */
export default function AuthFormAlert({ message, children, colors }) {
  if (!message && !children) return null;

  return (
    <View
      style={{
        marginBottom: 14,
        padding: 12,
        borderRadius: 12,
        backgroundColor: colors.dangerBg,
        borderWidth: 1,
        borderColor: colors.border,
      }}
      accessibilityRole="alert"
    >
      {message ? (
        <Text style={{ color: colors.dangerText, fontWeight: "600", lineHeight: 20 }}>{message}</Text>
      ) : null}
      {children ? <View style={{ marginTop: message ? 8 : 0 }}>{children}</View> : null}
    </View>
  );
}

export function AuthAlertLoginLink({ navigation, colors, params }) {
  return (
    <TouchableOpacity onPress={() => navigateToLogin(navigation, params)} accessibilityRole="link">
      <Text style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}>Go to sign in</Text>
    </TouchableOpacity>
  );
}

export function AuthAlertRegisterLink({ navigation, colors, params }) {
  return (
    <TouchableOpacity onPress={() => navigateToRegister(navigation, params)} accessibilityRole="link">
      <Text style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}>Create an account</Text>
    </TouchableOpacity>
  );
}
