import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../hooks/useAppTheme";
import { useUserStore } from "../stores/userStore";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "../stores/privacyPolicyStore";
import { useToastStore } from "../stores/toastStore";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";
import { PRIVACY } from "@shared/storefrontLabels.js";
import { serverDate } from "@shared/serverTime.js";
import { dateLocale } from "@shared/i18n/translate.js";

export default function PrivacyPolicyScreen() {
  const { colors } = useAppTheme();
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const loaded = usePrivacyPolicyStore((s) => s.loaded);
  const accepting = usePrivacyPolicyStore((s) => s.accepting);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const accept = usePrivacyPolicyStore((s) => s.accept);
  const user = useUserStore((s) => s.user);
  const token = useUserStore((s) => s.token);

  React.useEffect(() => {
    void fetchPolicy({ force: true });
  }, [fetchPolicy]);

  if (!loaded) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  const needsAcceptance = !!token && userNeedsPolicyAcceptance(policy, user);

  const handleAccept = async () => {
    const result = await accept();
    if (result.ok) {
      useToastStore.getState().show(PRIVACY.accepted);
    } else {
      useToastStore.getState().show(result.error?.response?.data?.error ?? "Could not record acceptance");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {Number(policy?.version ?? 0) > 0 ? (
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>
            {PRIVACY.versionLabel(policy.version)}
            {policy.updated_at ? ` · ${serverDate(policy.updated_at).toLocaleDateString(dateLocale())}` : ""}
          </Text>
        ) : null}

        <View style={panelStyle(colors, { padding: 16 })}>
          {policy?.content ? (
            <Text style={{ color: colors.text, fontSize: 14, lineHeight: 22 }} data-own="1">{policy.content}</Text>
          ) : (
            <Text style={{ color: colors.muted, fontSize: 13 }}>{PRIVACY.emptyBody}</Text>
          )}
        </View>

        {needsAcceptance ? (
          <TouchableOpacity
            onPress={() => void handleAccept()}
            disabled={accepting}
            style={[primaryButtonStyle(colors), { marginTop: 20, opacity: accepting ? 0.7 : 1 }]}
          >
            <Text style={primaryButtonTextStyle(colors)}>{accepting ? "Saving…" : PRIVACY.accept}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
