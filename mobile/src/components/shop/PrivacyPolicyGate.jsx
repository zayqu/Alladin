import React from "react";
import { Modal, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { useUserStore } from "../../stores/userStore";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "../../stores/privacyPolicyStore";
import { useToastStore } from "../../stores/toastStore";
import { getRootNavigation } from "../../navigation/getRootNavigation";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { PRIVACY } from "@shared/storefrontLabels.js";

/**
 * Global popup shown to signed-in users who haven't accepted the current
 * privacy policy version. Dismissible ("Not now") so browsing continues, but
 * order placement stays blocked server-side until acceptance.
 */
export default function PrivacyPolicyGate({ colors, navigation }) {
  const token = useUserStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const accepting = usePrivacyPolicyStore((s) => s.accepting);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const accept = usePrivacyPolicyStore((s) => s.accept);
  const [dismissedVersion, setDismissedVersion] = React.useState(0);

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy, token]);

  const needsAcceptance = !!token && userNeedsPolicyAcceptance(policy, user);
  const visible = needsAcceptance && dismissedVersion < Number(policy?.version ?? 0);

  const handleAccept = async () => {
    const result = await accept();
    if (result.ok) {
      useToastStore.getState().show(PRIVACY.accepted);
    } else {
      useToastStore.getState().show(result.error?.response?.data?.error ?? "Could not record acceptance");
    }
  };

  const dismiss = () => setDismissedVersion(Number(policy?.version ?? 0));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.55)",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <View style={panelStyle(colors, { padding: 20 })}>
          <Text style={{ color: colors.text, fontWeight: "700", fontSize: 17 }}>{PRIVACY.popupTitle}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 10 }}>
            {PRIVACY.popupBody}
          </Text>
          <TouchableOpacity
            onPress={() => {
              dismiss();
              getRootNavigation(navigation)?.navigate("PrivacyPolicy");
            }}
            style={{ marginTop: 14 }}
          >
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13, textDecorationLine: "underline" }}>
              {PRIVACY.readPolicy}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handleAccept()}
            disabled={accepting}
            style={[primaryButtonStyle(colors), { marginTop: 20, opacity: accepting ? 0.7 : 1 }]}
          >
            <Text style={primaryButtonTextStyle(colors)}>{accepting ? "Saving…" : PRIVACY.accept}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={dismiss} style={{ marginTop: 12, alignItems: "center", paddingVertical: 8 }}>
            <Text style={{ color: colors.muted, fontWeight: "600", fontSize: 13 }}>{PRIVACY.later}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
