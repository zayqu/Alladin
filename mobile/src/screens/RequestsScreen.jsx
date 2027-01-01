import React from "react";
import { FlatList, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { Text } from "../components/Text";
import Chip from "../components/shop/Chip";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { PrivatePhoto, RequestProblem, RequestStateLine } from "../components/shop/RequestParts";
import { useAppTheme } from "../hooks/useAppTheme";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";
import { REQUESTS, REQUEST_GROUPS, amountLine, inGroup } from "@shared/requests.js";
import { NOTICES } from "@shared/notices.js";
import { connectionProblem } from "@shared/connection.js";

/** Everything this customer asked a price for. */
export default function RequestsScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "Requests" });
  const { colors } = useAppTheme();
  const [rows, setRows] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const [group, setGroup] = React.useState("");
  const [more, setMore] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(async () => {
    try {
      const { data } = await http.get("/v1/customer/getQuoteRequests", { timeout: 20_000 });
      setRows(data.requests);
      setMore(Boolean(data.more));
      setFailed(false);
    } catch (error) {
      setFailed(connectionProblem(error));
    }
  }, []);
  useFocusEffect(React.useCallback(() => { if (authed) void load(); }, [authed, load]));

  if (!authed || rows === null) return <RequestProblem status={failed ? "failed" : "loading"} onRetry={() => load()} />;
  const older = async () => {
    setBusy(true);
    try {
      const { data } = await http.get("/v1/customer/getQuoteRequests", { params: { before: rows.at(-1).id }, timeout: 20_000 });
      setRows((now) => [...now, ...data.requests]);
      setMore(Boolean(data.more));
    } catch (error) {
      setFailed(connectionProblem(error));
    }
    setBusy(false);
  };
  const ask = () => navigation.navigate("NewRequest");
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <FlatList
        data={rows.filter((row) => inGroup(row, group))}
        keyExtractor={(row) => String(row.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={rows.length ? (
          <View style={{ marginBottom: 16, gap: 12 }}>
            {failed ? <ConnectionNotice reason={failed} compact title={REQUESTS.loadFailed} body="Showing what we knew." onRetry={() => load()} /> : null}
            <TouchableOpacity accessibilityRole="button" onPress={ask} style={primaryButtonStyle(colors)}><Text style={primaryButtonTextStyle(colors)}>{REQUESTS.ask}</Text></TouchableOpacity>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{REQUEST_GROUPS.map(([value, label]) => <Chip key={value} label={label} active={group === value} onPress={() => setGroup(value)} />)}</View>
          </View>
        ) : null}
        ListFooterComponent={more ? <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void older()} style={outlineButtonStyle(colors, { marginTop: 16, opacity: busy ? 0.6 : 1 })}><Text style={outlineButtonTextStyle(colors)}>{NOTICES.older}</Text></TouchableOpacity> : null}
        ListEmptyComponent={rows.length
          ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 32, fontSize: 15 }}>{REQUESTS.emptyGroup}</Text>
          : <EmptyState icon="pricetags-outline" title={REQUESTS.emptyTitle} body={REQUESTS.emptyBody} action={REQUESTS.ask} onAction={ask} />}
        renderItem={({ item }) => (
          <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate("Request", { id: item.id })} style={panelStyle(colors, { padding: 14, flexDirection: "row", gap: 12 })}>
            <PrivatePhoto path={item.photo_id ? `getRequestPhoto/${item.photo_id}` : null} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>{item.what}</Text>
              <Text style={{ color: colors.muted, fontSize: 14, marginTop: 2 }}>{item.number} · {amountLine(item)}</Text>
              <RequestStateLine row={item} />
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} style={{ marginTop: 3 }} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
