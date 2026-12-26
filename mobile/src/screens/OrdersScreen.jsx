import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, View } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { OrderStatusBadge } from "../components/shop/StatusBadge";
import { useFocusEffect } from "@react-navigation/native";
import ScreenHeader from "../components/shop/ScreenHeader";
import { navigateToAccountOrderDetail, navigateToHomeTab, navigateToLogin } from "../navigation/getRootNavigation";
import { panelStyle } from "../theme/ui";

export default function OrdersScreen({ navigation, route }) {
  // In the menu the page stays and offers to sign in; opened from elsewhere it goes to the sign-in page.
  const tabMode = route.params?.tabMode === true;
  const authed = useRequireAuth(navigation, { nextScreen: "Orders", redirect: !tabMode });
  const edges = tabMode ? ["top", "left", "right"] : ["bottom", "left", "right"];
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

  useFocusEffect(
    React.useCallback(() => {
      if (authed) void load({});
    }, [authed, load])
  );

  const onRefresh = React.useCallback(() => load({ pull: true }), [load]);

  if (!authed && tabMode) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
        <ScreenHeader title="Orders" />
        <EmptyState icon="cube-outline" title="Sign in to see your orders" body="Follow every order here until it is delivered." action="Sign in" onAction={() => navigateToLogin(navigation)} />
      </SafeAreaView>
    );
  }

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={edges}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (busy && orders.length === 0 && !refreshing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={edges}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListHeaderComponent={
          tabMode ? <View style={{ marginHorizontal: -16 }}><ScreenHeader title="Orders" /></View> : null
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          failed ? (
            <ConnectionNotice onRetry={() => void load({})} />
          ) : (
            <EmptyState
              icon="cube-outline"
              title="No orders yet"
              body="Your orders and their delivery updates will show here."
              action="Start shopping"
              onAction={() => navigateToHomeTab(navigation)}
            />
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigateToAccountOrderDetail(navigation, item.id)}
            style={panelStyle(colors, { padding: 16 })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontWeight: "600", color: colors.text, fontSize: 16 }} numberOfLines={1}>{item.order_number ?? `Order ${item.id}`}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </View>
            <Text style={{ color: colors.muted, marginTop: 3, fontSize: 13 }}>
              {new Date(item.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
              {item.item_count != null ? ` · ${item.item_count} item${item.item_count !== 1 ? "s" : ""}` : ""}
              {item.current_location_name ? ` · ${item.current_location_name}` : ""}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
              <OrderStatusBadge status={item.order_status} isDark={isDark} />
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>{fmt(item.total_tzs)}</Text>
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
