import React from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { publicHttp } from "../api/http";
import { Text } from "../components/Text";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { useAppTheme } from "../hooks/useAppTheme";
import { panelStyle, screenTitleStyle, sectionTitleStyle } from "../theme/ui";
import { connectionProblem } from "@shared/connection.js";
import { AGENTS } from "@shared/shipping.js";

/** The agents who agreed to be shown. */
export default function ShippingAgentsScreen() {
  const { colors } = useAppTheme();
  const [agents, setAgents] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => publicHttp.get("/v1/getShippingAgentsPublic", { timeout: 20_000 })
    .then(({ data }) => { setAgents(data.agents); setFailed(false); }, (error) => setFailed(connectionProblem(error))), []);
  React.useEffect(() => void load(), [load]);
  const body = { color: colors.text, fontSize: 15, lineHeight: 22 };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}>
        <Text style={screenTitleStyle(colors)}>{AGENTS.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{AGENTS.intro}</Text>
        {failed ? <ConnectionNotice reason={failed} title={AGENTS.failed} onRetry={load} /> : !agents ? <ActivityIndicator color={colors.accent} /> : agents.length === 0 ? <Text style={body}>{AGENTS.none}</Text> : agents.map((agent) => (
          <View key={agent.id} style={panelStyle(colors, { padding: 16, gap: 6 })}>
            <Text style={sectionTitleStyle(colors)} data-own="1">{agent.name}</Text>
            {agent.city ? <Text style={{ color: colors.muted, fontSize: 14 }} data-own="1">{agent.city}</Text> : null}
            {agent.about ? <Text style={body}>{agent.about}</Text> : null}
            {agent.countries ? <Text style={body}><Text style={{ fontWeight: "600" }}>{AGENTS.countries}: </Text>{agent.countries}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
