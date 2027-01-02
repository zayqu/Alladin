import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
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
import { RADIUS, panelStyle } from "../theme/ui";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import Chip from "../components/shop/Chip";
import RemoteImage from "../components/RemoteImage";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import { ORDER_GROUPS } from "@shared/storefrontLabels.js";
import { orderTurn } from "@shared/orderHelp.js";
import { serverDate } from "@shared/serverTime.js";
import { connectionProblem } from "@shared/connection.js";
import { dateLocale } from "@shared/i18n/translate.js";

export default function OrdersScreen({ navigation, route }) {
  // In the menu the page stays and offers to sign in; opened from elsewhere it goes to the sign-in page.
  const tabMode = route.params?.tabMode === true;
  const authed = useRequireAuth(navigation, { nextScreen: "Orders", redirect: !tabMode });
  const edges = tabMode ? ["left", "right"] : ["bottom", "left", "right"];
  const [orders, setOrders] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [page, setPage] = React.useState(1);
  const [group, setGroup] = React.useState("");
  const [busy, setBusy] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const { colors, isDark } = useAppTheme();
  const fmt = useFormatMoney();
  const tabBottomPad = useTabScreenPadding(16);

  const load = React.useCallback(
    async ({ pull } = {}) => {
      if (pull) setRefreshing(true);
      else setBusy(true);
      try {
        setFailed(false);
        const r = await http.get("/v1/customer/getMyOrders", { params: { page, per_page: 10, group: group || undefined }, timeout: 20_000 });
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
      } catch (error) {
        setFailed(connectionProblem(error));
      } finally {
        setBusy(false);
        setRefreshing(false);
      }
    },
    [page, group]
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

  if (busy && orders.length === 0 && !refreshing && !group) {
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
          <View style={{ marginHorizontal: -16, marginBottom: 16 }}>
            {tabMode ? <ScreenHeader title="Orders" /> : null}
            {failed && orders.length > 0 ? <ConnectionNotice reason={failed} compact title="We can’t load your orders right now" body="This is what we knew at your last visit." busy={busy} onRetry={() => load({})} style={{ marginHorizontal: 16, marginBottom: 12 }} /> : null}
            {orders.length > 0 || group ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
                {ORDER_GROUPS.map(([value, label]) => (
                  <Chip key={value} label={label} active={group === value} onPress={() => { setGroup(value); setPage(1); }} />
                ))}
              </ScrollView>
            ) : null}
          </View>
        }
        contentContainerStyle={{ padding: 16, paddingTop: tabMode ? 0 : 16, paddingBottom: tabMode ? tabBottomPad : 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          busy ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
          ) : failed ? (
            <ConnectionNotice reason={failed} title="We can’t load your orders right now" body="They are safe. Check your connection, then try again." onRetry={() => load({})} />
          ) : (
            <EmptyState
              icon="cube-outline"
              title={group ? "No orders here" : "No orders yet"}
              body={group ? undefined : "Your orders and their delivery updates will show here."}
              action="Start shopping"
              onAction={() => navigateToHomeTab(navigation)}
            />
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigateToAccountOrderDetail(navigation, item.id)}
            style={panelStyle(colors, { padding: 14, flexDirection: "row", gap: 14 })}
          >
            <RemoteImage uri={item.photo} width={64} resizeMode="contain" containerStyle={{ width: 64, height: 64, borderRadius: RADIUS.sm, backgroundColor: PHOTO_SURFACE.bg }} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontWeight: "600", color: colors.text, fontSize: 16, lineHeight: 21 }} numberOfLines={2}>
                {item.first_item ?? item.order_number}{item.item_count > 1 ? ` and ${item.item_count - 1} more` : ""}
              </Text>
              {orderTurn(item) ? <Text style={{ color: colors.accentInk, fontWeight: "600", fontSize: 15, lineHeight: 20, marginTop: 4 }}>{orderTurn(item)}</Text> : null}
              <Text style={{ color: colors.muted, marginTop: 3, fontSize: 13, lineHeight: 18 }}>
                {item.order_number} · {serverDate(item.created_at).toLocaleDateString(dateLocale(), { year: "numeric", month: "short", day: "numeric" })}
                {item.current_location_name ? ` · ${item.current_location_name}` : ""}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 10 }}>
                <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>{fmt(item.total_tzs)}</Text>
                <OrderStatusBadge status={item.order_status} isDark={isDark} />
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} style={{ alignSelf: "center" }} />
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
