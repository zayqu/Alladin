import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { publicHttp } from "../api/http";
import { Text } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToConversation } from "../navigation/getRootNavigation";
import { outlineButtonTextStyle, panelStyle, screenTitleStyle, tintButtonStyle } from "../theme/ui";
import { RETURNS } from "@shared/help.js";
import { CHAT } from "@shared/messages.js";

/** What the owner wrote in the admin about returns and refunds. */
export default function ReturnsPolicyScreen({ navigation }) {
  const { colors } = useAppTheme();
  const [policy, setPolicy] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => {
    publicHttp.get("/v1/getReturnsPolicyPublic", { timeout: 20_000 }).then(({ data }) => { setPolicy(data.policy); setFailed(false); }).catch(() => setFailed(true));
  }, []);
  React.useEffect(load, [load]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
        <Text style={screenTitleStyle(colors)}>{RETURNS.title}</Text>
        {failed ? <ConnectionNotice title={RETURNS.failed} onRetry={load} /> : !policy ? <ActivityIndicator color={colors.accent} /> : (
          <>
            <View style={panelStyle(colors, { padding: 16 })}><Text style={{ color: colors.text, fontSize: 16, lineHeight: 24 }}>{policy.content}</Text></View>
            <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation)} style={tintButtonStyle(colors)}><Text style={outlineButtonTextStyle(colors)}>{CHAT.start}</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
