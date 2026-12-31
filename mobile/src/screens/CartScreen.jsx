import React from "react";
import { ActivityIndicator, FlatList, TouchableOpacity, View, StyleSheet } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import RemoteImage from "../components/RemoteImage";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import http from "../api/http";
import { useCartStore, selectCartItemCount } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { CART } from "@shared/storefrontLabels.js";
import { canOrderMinimum, minimumOrderQuantity } from "@shared/productStock.js";
import { unitsInCart } from "@shared/productColors.js";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { useToastStore } from "../stores/toastStore";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import {
  navigateToCheckout,
  navigateToHomeTab,
  navigateToLogin,
} from "../navigation/getRootNavigation";
import { hapticLight, hapticSuccess } from "../utils/haptics";
import { saveCheckoutDraft } from "../utils/checkoutDraft";
import { SummaryRow } from "../components/shop/Rows";
import ScreenHeader from "../components/shop/ScreenHeader";
import {
  inputStyle,
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  qtyBtnStyle,
  qtyControlStyle,
  RADIUS,
} from "../theme/ui";

export default function CartScreen({ navigation }) {
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const { items, cart, guestToken, refresh, updateItem, removeItem } = useCartStore();
  const token = useUserStore((s) => s.token);
  const loading = useCartStore((s) => s.loading);
  const failed = useCartStore((s) => s.failed);
  const cartRefreshing = useCartStore((s) => s.refreshing);

  const [couponCode, setCouponCode] = React.useState("");
  const [couponResult, setCouponResult] = React.useState(null);
  const [couponError, setCouponError] = React.useState("");
  const [applyingCoupon, setApplyingCoupon] = React.useState(false);
  const { colors } = useAppTheme();
  const fmt = useFormatMoney();

  const unitCount = selectCartItemCount({ items });
  const unpriced = items.some((item) => !(Number(item.price_tzs) > 0));
  const belowMinimum = items.some((item) => Number(item.quantity) < minimumOrderQuantity(item));

  React.useEffect(() => {
    void refresh(selectedCurrencyId);
  }, [refresh, selectedCurrencyId]);

  const subtotalTzs = cart?.subtotal_tzs ?? items.reduce((s, i) => s + (Number(i.price_tzs) || 0) * (Number(i.quantity) || 0), 0);
  const discountTzs = couponResult?.discount_tzs ?? 0;
  const totalTzs = Math.max(0, subtotalTzs - discountTzs);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    setCouponError("");
    setCouponResult(null);
    try {
      const tokenHdr = guestToken;
      if (!tokenHdr) {
        await refresh(selectedCurrencyId, { silent: true });
      }
      const hdr = useCartStore.getState().guestToken;
      const headers = hdr ? { "X-Guest-Token": hdr } : {};
      const { data } = await http.post(
        "/v1/applyCoupon",
        { code: couponCode.trim(), subtotal_tzs: subtotalTzs },
        { headers }
      );
      setCouponResult(data);
      const appliedMsg = typeof data?.message === "string" ? data.message : "Coupon applied";
      useToastStore.getState().show(appliedMsg);
      void hapticSuccess();
    } catch (e) {
      setCouponError(e?.response?.data?.error ?? CART.couponInvalid);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const clearCoupon = () => {
    if (couponResult) {
      useToastStore.getState().show("Coupon removed");
      void hapticLight();
    }
    setCouponResult(null);
    setCouponCode("");
    setCouponError("");
  };

  const combined = useCartStore((s) => s.combined);

  const goCheckout = () => {
    if (belowMinimum) return;
    void hapticLight();
    const payload = {
      subtotalTzs,
      discountTzs,
      couponCode: couponResult ? couponCode.trim() : undefined,
    };
    void saveCheckoutDraft({ couponCode: couponResult ? couponCode.trim() : null });
    if (!token) {
      navigateToLogin(navigation, { next: "Checkout", checkoutParams: payload });
      return;
    }
    navigateToCheckout(navigation, payload);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["left", "right"]}>
      <ScreenHeader
        title="Cart"
        subtitle={
          items.length > 0
            ? `${unitCount} item${unitCount !== 1 ? "s" : ""} in your cart`
            : undefined
        }
      />
      <FlatList
        data={items}
        refreshing={cartRefreshing}
        onRefresh={() => void refresh(selectedCurrencyId, { pullOnly: true })}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          failed && items.length > 0 ? (
            <ConnectionNotice reason={failed} compact busy={cartRefreshing} body={CART.stale} style={{ marginBottom: 12 }} onRetry={() => refresh(selectedCurrencyId, { pullOnly: true })} />
          ) : combined && items.length > 0 ? (
            <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>{CART.combined}</Text>
          ) : loading && items.length > 0 && !cartRefreshing ? (
            <View style={{ paddingVertical: 10, alignItems: "center" }}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          loading && items.length === 0 ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />
          ) : failed ? (
            <ConnectionNotice reason={failed} busy={cartRefreshing} title={CART.failedTitle} onRetry={() => refresh(selectedCurrencyId, { pullOnly: true })} />
          ) : (
            <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
              <Ionicons name="cart-outline" size={56} color={colors.muted} />
              <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, marginTop: 16 }}>{CART.emptyTitle}</Text>
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 13 }}>
                {CART.emptyBody}
              </Text>
              <TouchableOpacity
                onPress={() => navigateToHomeTab(navigation)}
                style={primaryButtonStyle(colors, { marginTop: 20, paddingHorizontal: 24 })}
              >
                <Text style={primaryButtonTextStyle(colors)}>{CART.continueShopping}</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => {
          const minimum = minimumOrderQuantity(item);
          const missing = minimum - Number(item.quantity);
          const atMinimum = Number(item.quantity) <= (item.color ? 1 : minimum);
          const open = () => navigateToProductDetail(navigation, { id: item.product_id, slug: item.product_slug });
          return (
            <View style={panelStyle(colors, { padding: 14 })}>
              <TouchableOpacity onPress={open} style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ width: 72, height: 72, borderRadius: RADIUS.sm, overflow: "hidden", backgroundColor: colors.bgMuted }}>
                  <RemoteImage
                    uri={item.primary_image ?? item.product_image}
                    resizeMode="contain"
                    containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }}
                    accessibilityLabel={item.product_name}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontWeight: "600", color: colors.text, fontSize: 16, lineHeight: 21 }} numberOfLines={3}>
                    {item.product_name}
                  </Text>
                  <Text style={{ color: colors.muted, marginTop: 3, fontSize: 13 }}>{item.price_tzs > 0 ? `${fmt(item.price_tzs)} each` : CART.noPrice}</Text>
                  <Text style={{ fontWeight: "600", color: colors.text, fontSize: 16, marginTop: 4 }}>
                    {item.price_tzs > 0 ? fmt(item.price_tzs * item.quantity) : "—"}
                  </Text>
                </View>
              </TouchableOpacity>
              {missing > 0 ? (
                <View style={{ marginTop: 10, gap: 4 }}>
                  <Text style={{ color: colors.dangerText }}>
                    {item.color
                      ? `Add ${missing} more in any colour. The minimum order is ${unitsInCart(items, item.product_id) + missing} in total.`
                      : `Minimum order: ${minimum} pieces`}
                  </Text>
                  {canOrderMinimum(item) ? (
                    <TouchableOpacity onPress={() => void updateItem(item.id, minimum)} style={{ paddingVertical: 6 }}>
                      <Text style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}>{item.color ? `Add ${missing} of this colour` : `Set to ${minimum}`}</Text>
                    </TouchableOpacity>
                  ) : <Text style={{ color: colors.muted }}>Remove this item to continue.</Text>}
                </View>
              ) : null}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                <View style={qtyControlStyle(colors)}>
                  <TouchableOpacity
                    onPress={() => {
                      void hapticLight();
                      void updateItem(item.id, Number(item.quantity) - 1);
                    }}
                    disabled={atMinimum}
                    accessibilityLabel="Fewer"
                    style={[qtyBtnStyle(), atMinimum ? { opacity: 0.3 } : null]}
                  >
                    <Ionicons name="remove" size={18} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text, minWidth: 40, textAlign: "center" }}>{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => {
                      void hapticLight();
                      void updateItem(item.id, Number(item.quantity) + 1);
                    }}
                    accessibilityLabel="More"
                    style={qtyBtnStyle()}
                  >
                    <Ionicons name="add" size={18} color={colors.text} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    void hapticLight();
                    void removeItem(item.id);
                  }}
                  hitSlop={8}
                  style={{ paddingVertical: 10, paddingHorizontal: 6 }}
                >
                  <Text style={{ color: colors.text, fontWeight: "600", fontSize: 15 }}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          items.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              <View style={panelStyle(colors, { padding: 14 })}>
                <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text, marginBottom: 10 }}>Promo code</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput
                    value={couponCode}
                    onChangeText={setCouponCode}
                    placeholder={CART.couponPlaceholder}
                    placeholderTextColor={colors.muted}
                    autoCapitalize="characters"
                    style={inputStyle(colors, { flex: 1 })}
                  />
                  <TouchableOpacity
                    onPress={() => void applyCoupon()}
                    disabled={applyingCoupon}
                    style={primaryButtonStyle(colors, { paddingHorizontal: 16, opacity: applyingCoupon ? 0.6 : 1 })}
                  >
                    <Text style={primaryButtonTextStyle(colors)}>{applyingCoupon ? "…" : "Apply"}</Text>
                  </TouchableOpacity>
                </View>
                {couponError ? <Text style={{ color: colors.dangerText, marginTop: 8, fontSize: 12 }}>{couponError}</Text> : null}
                {couponResult ? (
                  <>
                    <Text style={{ color: colors.success, marginTop: 8, fontWeight: "600", fontSize: 13 }}>
                      − {fmt(couponResult.discount_tzs ?? 0)} applied
                    </Text>
                    <TouchableOpacity onPress={clearCoupon} style={{ marginTop: 6 }}>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>Remove coupon</Text>
                    </TouchableOpacity>
                  </>
                ) : null}
              </View>

              <View style={{ marginTop: 16, paddingHorizontal: 2 }}>
                <SummaryRow colors={colors} label={`Subtotal (${unitCount} ${unitCount === 1 ? "item" : "items"})`} value={unpriced ? "—" : fmt(subtotalTzs)} />
                {discountTzs > 0 ? <SummaryRow colors={colors} label="Discount" value={`− ${fmt(discountTzs)}`} valueColor={colors.success} /> : null}
                <SummaryRow colors={colors} label="Shipping" value="Not included" />
                <SummaryRow colors={colors} total label="Total" value={unpriced ? "—" : fmt(totalTzs)} />
                <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 12 }}>
                  Shipping, import duties and taxes depend on your destination.
                </Text>
              </View>
            </View>
          ) : null
        }
      />
      {items.length > 0 ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: colors.tabBarBg,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
          }}
        >
          <TouchableOpacity
            onPress={goCheckout}
            disabled={belowMinimum || unpriced}
            style={primaryButtonStyle(colors, { opacity: belowMinimum || unpriced ? 0.55 : 1 })}
          >
            <Text style={primaryButtonTextStyle(colors)}>{unpriced ? "Check out" : `Check out · ${fmt(totalTzs)}`}</Text>
          </TouchableOpacity>
          {unpriced ? <Text style={{ color: colors.dangerText, fontSize: 14, textAlign: "center", marginTop: 8 }}>{CART.noPriceHelp}</Text> : null}
          {!token ? (
            <Text style={{ color: colors.muted, fontSize: 13, textAlign: "center", marginTop: 8 }}>{CART.checkoutSignInRequired}</Text>
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
