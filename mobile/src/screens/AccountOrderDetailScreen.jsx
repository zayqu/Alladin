import React from "react";
import { ActivityIndicator, ScrollView, View, StyleSheet } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { ListRows, SummaryRow } from "../components/shop/Rows";
import { problemItems, canReportProblem, problemStatusLabel } from "@shared/orderProblems.js";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import RemoteImage from "../components/RemoteImage";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { proofWaiting } from "@shared/paymentProof.js";
import { HANDOVER } from "@shared/handover.js";
import { ORDER_LOAD, STOCK_REVIEW, orderNext, paymentKey } from "@shared/orderHelp.js";
import { OrderStatusBadge, PaymentStatusBadge } from "../components/shop/StatusBadge";
import { panelStyle, screenSubtitleStyle, screenTitleStyle, sectionTitleStyle, RADIUS } from "../theme/ui";
import { navigateToConversation } from "../navigation/getRootNavigation";
import { CHAT } from "@shared/messages.js";
import CancelOrder from "../components/shop/CancelOrder";
import HandoverFiles from "../components/shop/HandoverFiles";
import RouteLine from "../components/shop/RouteLine";
import PendingPayment from "../components/shop/PendingPayment";
import ShippingQuote from "../components/shop/ShippingQuote";
import ReviewAsk from "../components/shop/ReviewAsk";
import OwnAgentInstead from "../components/shop/OwnAgentInstead";
import { OWN_AGENT, agentLines, canUseOwnAgent, paidInTotal, shippingLabel, shippingText, showsShippingQuote } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { connectionProblem } from "@shared/connection.js";
import { countryName, dateLocale } from "@shared/i18n/translate.js";

function formatPaymentMethod(method) {
  if (!method) return "—";
  if (method === "manual_transfer") return "Bank transfer";
  return method.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

const sentence = (text) => { const t = String(text ?? "").replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };

export default function AccountOrderDetailScreen({ navigation, route }) {
  const orderId = route.params?.orderId;
  // Signed out in the meantime: sign in and come back to this order.
  const authed = useRequireAuth(navigation, { nextScreen: "AccountOrderDetail", nextParams: route.params });
  const [order, setOrder] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [activities, setActivities] = React.useState([]);
  const [problems, setProblems] = React.useState([]);
  const [quote, setQuote] = React.useState(null);
  const [way, setWay] = React.useState(null);
  const [handover, setHandover] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [version, setVersion] = React.useState(0);
  /** The last check failed; when it was read before, that stays on screen with its time. */
  const [failed, setFailed] = React.useState(false);
  const [seenAt, setSeenAt] = React.useState(null);
  const refresh = () => setVersion((n) => n + 1);
  const { colors, isDark } = useAppTheme();
  const fmt = useFormatMoney();

  React.useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    http
      .get(`/v1/customer/getMyOrder/${orderId}`, { timeout: 20_000 })
      .then((r) => {
        setFailed(false);
        setSeenAt(new Date());
        setOrder(r.data.order ?? null);
        setItems(Array.isArray(r.data.items) ? r.data.items : []);
        setActivities(Array.isArray(r.data.activities) ? r.data.activities : []);
        setProblems(Array.isArray(r.data.problems) ? r.data.problems : []);
        setQuote(r.data.shipping_quote ?? null);
        setWay(r.data.route ?? null);
        setHandover(r.data.handover ?? []);
      })
      .catch((e) => {
        const missing = e?.response?.status === 404;
        setFailed(missing ? false : connectionProblem(e));
        if (missing) setOrder(null);
      })
      .finally(() => setLoading(false));
  }, [orderId, version]);

  // Coming back from a report, show it.
  React.useEffect(() => navigation.addListener("focus", () => setVersion((n) => n + 1)), [navigation]);

  if (loading || !authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }} edges={["bottom", "left", "right"]}>
        {failed ? (
          <ConnectionNotice reason={failed} title={ORDER_LOAD.failedTitle} body={ORDER_LOAD.failedBody} onRetry={refresh} />
        ) : (
          <EmptyState icon="cube-outline" title={ORDER_LOAD.missingTitle} body={ORDER_LOAD.missingBody} action={ORDER_LOAD.orders} onAction={() => navigation.navigate("Orders")} />
        )}
      </SafeAreaView>
    );
  }

  const heading = sectionTitleStyle(colors, { marginTop: 28, marginBottom: 10 });
  const lineItems = items.length ? items : order.items ?? [];
  const timeline = activities.length ? activities : [];
  const next = orderNext(order, quote);
  const ownAgent = order.shipping_by === OWN_AGENT;
  const pending = order.payment_status !== "paid" && order.order_status === "pending_payment";
  const cancelledUnpaid = order.order_status === "cancelled" && !["paid", "refunded"].includes(order.payment_status);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {failed && seenAt ? (
          <ConnectionNotice reason={failed} compact title={ORDER_LOAD.failedTitle} body={`${ORDER_LOAD.stale} ${seenAt.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}.`} onRetry={refresh} style={{ marginBottom: 16 }} />
        ) : null}
        <Text style={screenTitleStyle(colors)}>{order.order_number ?? `Order ${order.id}`}</Text>
        <Text style={screenSubtitleStyle(colors)}>
          Placed {serverDate(order.created_at).toLocaleDateString(dateLocale(), { year: "numeric", month: "long", day: "numeric" })}
        </Text>

        {pending ? <PendingPayment key={paymentKey(order)} order={order} colors={colors} onChanged={refresh} /> : null}

        {order.stock_review ? (
          <View style={panelStyle(colors, { padding: 16, marginTop: 20 })} accessibilityRole="alert">
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: "700" }}>{STOCK_REVIEW.title}</Text>
            <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22, marginTop: 6 }}>{STOCK_REVIEW.body} {STOCK_REVIEW.refund}</Text>
          </View>
        ) : null}

        {showsShippingQuote(order) ? (
          <>
            <Text style={heading}>Shipping</Text>
            <ShippingQuote order={order} quote={quote} colors={colors} onChanged={refresh} />
            {canUseOwnAgent(order, quote) ? <OwnAgentInstead order={order} colors={colors} onChanged={refresh} /> : null}
          </>
        ) : null}

        <Text style={heading}>Status</Text>
        <View style={panelStyle(colors, { paddingHorizontal: 16 })}>
          {[
            ["Payment", `${fmt(order.total_tzs)} · ${formatPaymentMethod(order.payment_method)}`, cancelledUnpaid ? <Text key="p" style={{ color: colors.muted }}>Nothing to pay</Text> : <PaymentStatusBadge key="p" status={order.payment_status} isDark={isDark} />],
            ["Order", order.current_location_name, <OrderStatusBadge key="o" status={order.order_status} isDark={isDark} />],
          ].map(([label, hint, badge], i) => (
            <View
              key={label}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, color: colors.text }}>{label}</Text>
                {hint ? <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>{hint}</Text> : null}
              </View>
              {badge}
            </View>
          ))}
        </View>

        {timeline.length > 0 || next || way ? (
          <>
            <Text style={heading}>Track your order</Text>
            <View style={panelStyle(colors, { padding: 16 })}>
              {way ? <View style={{ paddingBottom: 16, marginBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}><RouteLine route={way} colors={colors} /></View> : null}
              {next ? (
                <Text style={{ color: colors.text, fontSize: 15, lineHeight: 21, marginBottom: timeline.length ? 18 : 0 }}>
                  <Text style={{ fontWeight: "600" }}>Next: </Text>{next}
                </Text>
              ) : null}
              {timeline.map((event, idx) => {
                const last = idx === timeline.length - 1;
                return (
                  <View key={event.id ?? idx} style={{ flexDirection: "row", gap: 14 }}>
                    <View style={{ alignItems: "center", width: 12 }}>
                      <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 4, backgroundColor: idx === 0 ? colors.accent : colors.borderStrong }} />
                      {!last ? <View style={{ flex: 1, width: 2, marginVertical: 4, backgroundColor: colors.border }} /> : null}
                    </View>
                    <View style={{ flex: 1, paddingBottom: last ? 0 : 18 }}>
                      <Text style={{ fontWeight: "600", color: colors.text, fontSize: 15 }}>{sentence(event.title)}</Text>
                      {event.detail ? <Text style={{ color: colors.muted, marginTop: 2, fontSize: 14, lineHeight: 19 }}>{sentence(event.detail)}</Text> : null}
                      <Text style={{ color: colors.muted, marginTop: 3, fontSize: 12 }}>
                        {serverDate(event.created_at).toLocaleString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {handover.length ? (
          <>
            <Text style={heading}>{HANDOVER.title}</Text>
            <HandoverFiles order={order} files={handover} colors={colors} />
          </>
        ) : null}

        <Text style={heading}>Items</Text>
        <View style={panelStyle(colors, { padding: 16 })}>
          {lineItems.map((line, i) => (
            <View key={line.id} style={{ flexDirection: "row", marginTop: i ? 14 : 0, gap: 12, alignItems: "center" }}>
              <View style={{ width: 60, height: 60, borderRadius: RADIUS.sm, overflow: "hidden", backgroundColor: colors.bgMuted }}>
                <RemoteImage uri={line.product_image} width={60} resizeMode="contain" containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }} accessibilityLabel={line.product_name} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: colors.text, fontSize: 15, lineHeight: 20 }} numberOfLines={2} data-own="1">{line.product_name}</Text>
                <Text style={{ color: colors.muted, marginTop: 2, fontSize: 13 }}>{line.quantity} × {fmt(line.unit_price_tzs)}</Text>
              </View>
              <Text style={{ fontWeight: "600", color: colors.text, fontSize: 15 }}>{fmt(line.line_total_tzs ?? line.total_price_tzs)}</Text>
            </View>
          ))}
          <View style={{ marginTop: 14, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
            <SummaryRow colors={colors} label="Subtotal" value={fmt(order.subtotal_tzs)} />
            {Number(order.discount_tzs) > 0 ? (
              <SummaryRow colors={colors} label={`Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`} value={`− ${fmt(order.discount_tzs)}`} valueColor={colors.success} />
            ) : null}
            <SummaryRow colors={colors} label={shippingLabel(order)} value={shippingText(order, quote, fmt)} />
            <SummaryRow colors={colors} total label="Total" value={fmt(order.total_tzs)} />
            {paidInTotal(order, quote) ? <SummaryRow colors={colors} label="You paid, with shipping" value={fmt(paidInTotal(order, quote))} /> : null}
          </View>
        </View>

        <ReviewAsk order={order} items={lineItems} colors={colors} navigation={navigation} />
        {problems.length > 0 ? (
          <>
            <Text style={heading}>Your reports</Text>
            <View style={panelStyle(colors, { padding: 16, gap: 16 })}>
              {problems.map((p) => (
                <View key={p.id}>
                  <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}>{problemItems(lineItems).find((i) => i.id === p.order_item_id)?.label ?? p.product_name}</Text>
                  <Text style={{ color: colors.muted, marginTop: 2, fontSize: 14, lineHeight: 19 }}>{p.reason}</Text>
                  <Text style={{ color: colors.text, marginTop: 4, fontSize: 14, fontWeight: "600" }}>{problemStatusLabel(p.status)}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <ListRows
          colors={colors}
          style={{ marginTop: 20 }}
          rows={[
            { icon: "chatbubble-ellipses-outline", title: CHAT.aboutOrder, onPress: () => navigateToConversation(navigation, { topic: order.id }) },
            ...(canReportProblem(order) ? [
              {
                icon: "alert-circle-outline",
                title: "Report a problem",
                hint: "Damaged, missing or wrong items",
                onPress: () =>
                  navigation.navigate("ReportProblem", {
                    orderId: order.id,
                    orderNumber: order.order_number,
                    items: lineItems.map(({ id, product_name, quantity, unit_price_tzs, product_image }) => ({ id, product_name, quantity: Number(quantity), unit_price_tzs, product_image })),
                  }),
              },
            ] : []),
          ]}
        />

        <Text style={heading}>{ownAgent ? "Your agent in China" : "Delivery"}</Text>
        <View style={panelStyle(colors, { padding: 16, flexDirection: "row", gap: 14 })}>
          <Ionicons name="location-outline" size={20} color={colors.text} style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 16 }}>{(ownAgent ? order.agent_name : order.customer_name ?? order.full_name) ?? "—"}</Text>
            <Text style={{ color: colors.muted, marginTop: 3, fontSize: 14, lineHeight: 20 }}>
              {[
                order.shipping_address_line1 ?? order.address,
                [order.shipping_city ?? order.city, order.shipping_region, countryName(order.shipping_country)].filter(Boolean).join(", "),
                ...(ownAgent ? agentLines(order).slice(1) : [order.customer_phone ?? order.phone]),
              ].filter(Boolean).join("\n")}
            </Text>
            {(order.shipping_notes ?? order.notes) ? (
              <Text style={{ color: colors.muted, marginTop: 8, fontSize: 14 }}>Note: {order.shipping_notes ?? order.notes}</Text>
            ) : null}
          </View>
        </View>
        {pending && !proofWaiting(order) && !order.part_paid ? <CancelOrder orderId={order.id} colors={colors} onCancelled={refresh} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
