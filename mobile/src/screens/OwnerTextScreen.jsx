import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { publicHttp } from "../api/http";
import { Text } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToConversation } from "../navigation/getRootNavigation";
import { outlineButtonTextStyle, panelStyle, screenTitleStyle, tintButtonStyle } from "../theme/ui";
import { RETURNS, TERMS } from "@shared/help.js";
import { CHAT } from "@shared/messages.js";
import { connectionProblem } from "@shared/connection.js";

const TEXTS = { Terms: ["/v1/getTermsPublic", TERMS], ReturnsPolicy: ["/v1/getReturnsPolicyPublic", RETURNS] };

/** A text the owner wrote in the admin: returns or terms, by the name of the screen. */
export default function OwnerTextScreen({ navigation, route }) {
  const [url, words] = TEXTS[route.name];
  const { colors } = useAppTheme();
  const [policy, setPolicy] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => {
    return publicHttp.get(url, { timeout: 20_000 }).then(({ data }) => { setPolicy(data.policy); setFailed(false); }).catch((error) => setFailed(connectionProblem(error)));
  }, [url]);
  React.useEffect(() => void load(), [load]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
        <Text style={screenTitleStyle(colors)}>{words.title}</Text>
        {failed ? <ConnectionNotice reason={failed} title={words.failed} onRetry={load} /> : !policy ? <ActivityIndicator color={colors.accent} /> : (
          <>
            <View style={panelStyle(colors, { padding: 16 })}><Text style={{ color: colors.text, fontSize: 16, lineHeight: 24 }} data-own="1">{policy.content}</Text></View>
            <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation)} style={tintButtonStyle(colors)}><Text style={outlineButtonTextStyle(colors)}>{CHAT.start}</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
