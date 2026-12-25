import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { useRequireAuth } from "../navigation/useRequireAuth";
import ScreenHeader from "../components/shop/ScreenHeader";
import AccountNav from "../components/shop/AccountNav";
import { OrderStatusBadge } from "../components/shop/StatusBadge";
import { navigateToAccountOrderDetail, navigateToHomeTab } from "../navigation/getRootNavigation";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../theme/ui";

export default function OrdersScreen({ navigation }) {
  const authed = useRequireAuth(navigation, { nextScreen: "Orders" });
  const [orders, setOrders] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [page, setPage] = React.useState(1);
  const [busy, setBusy] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const { colors, isDark } = useAppTheme();
  const fmt = useFormatMoney();

  const load = React.useCallback(
    async ({ pull } = {}) => {
      if (pull) setRefreshing(true);
      else setBusy(true);
      try {
        setFailed(false);
        const r = await http.get("/v1/customer/getMyOrders", { params: { page, per_page: 10 } });
        const paginator = r.data.orders;
        if (paginator?.data && Array.isArray(paginator.data)) {
          setOrders(paginator.data);
          setMeta({
            current_page: paginator.current_page,
            last_page: paginator.last_page,
          });
        } else if (Array.isArray(paginator)) {
          setOrders(paginator);
          setMeta(null);
        } else {
          setOrders([]);
          setMeta(null);
        }
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
        setRefreshing(false);
      }
    },
    [page]
  );

  React.useEffect(() => {
    void load({});
  }, [load]);

  const onRefresh = React.useCallback(() => load({ pull: true }), [load]);

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (busy && orders.length === 0 && !refreshing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <View style={{ paddingHorizontal: 16 }}>
        <ScreenHeader title="My orders" />
        <AccountNav navigation={navigation} />
      </View>
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListHeaderComponent={
          busy && orders.length > 0 && !refreshing ? (
            <View style={{ paddingVertical: 10, alignItems: "center" }}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
            <Ionicons name="cube-outline" size={56} color={colors.muted} />
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, marginTop: 16 }}>
              {failed ? "Couldn’t load your orders. Check your connection." : "No orders yet"}
            </Text>
            <TouchableOpacity
              onPress={() => (failed ? void load({}) : navigateToHomeTab(navigation))}
              style={primaryButtonStyle(colors, { marginTop: 20, paddingHorizontal: 24 })}
            >
              <Text style={primaryButtonTextStyle(colors)}>{failed ? "Try again" : "Start shopping"}</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigateToAccountOrderDetail(navigation, item.id)}
            style={[panelStyle(colors), { padding: 16, flexDirection: "row", alignItems: "center", gap: 12 }]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Text style={{ fontWeight: "800", color: colors.text, fontSize: 14 }}>Order #{item.id}</Text>
                <OrderStatusBadge status={item.order_status} colors={colors} isDark={isDark} />
              </View>
              <Text style={{ color: colors.muted, marginTop: 6, fontSize: 12 }}>
                {new Date(item.created_at).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
                {item.current_location_name ? ` · ${item.current_location_name}` : ""}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontWeight: "700", color: colors.text }}>{fmt(item.total_tzs)}</Text>
              {item.item_count != null ? (
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
                  {item.item_count} item{item.item_count !== 1 ? "s" : ""}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>
        )}
      />
      {meta && meta.last_page > 1 ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 16, paddingVertical: 12 }}>
          <TouchableOpacity
            disabled={page <= 1 || busy}
            onPress={() => setPage((p) => Math.max(1, p - 1))}
            style={{ opacity: page <= 1 || busy ? 0.4 : 1 }}
          >
            <Text style={{ color: colors.text, fontWeight: "600" }}>Previous</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.muted }}>
            {page} / {meta.last_page}
          </Text>
          <TouchableOpacity
            disabled={page >= meta.last_page || busy}
            onPress={() => setPage((p) => p + 1)}
            style={{ opacity: page >= meta.last_page || busy ? 0.4 : 1 }}
          >
            <Text style={{ color: colors.text, fontWeight: "600" }}>Next</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
