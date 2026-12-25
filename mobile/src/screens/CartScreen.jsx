import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import { Ionicons } from "@expo/vector-icons";
import RemoteImage from "../components/RemoteImage";
import http from "../api/http";
import { useCartStore, selectCartItemCount } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { CART } from "@shared/storefrontLabels.js";
import { canOrderMinimum, minimumOrderQuantity } from "@shared/productStock.js";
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
  const listBottomPad = useTabScreenPadding(28);

  const unitCount = selectCartItemCount({ items });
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <ScreenHeader
        title="Shopping cart"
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
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: listBottomPad }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          loading && items.length > 0 && !cartRefreshing ? (
            <View style={{ paddingVertical: 10, alignItems: "center" }}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          loading && items.length === 0 ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />
          ) : (
            <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
              <Ionicons name="cart-outline" size={56} color={colors.muted} />
              <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, marginTop: 16 }}>{failed ? "Couldn’t load your cart" : CART.emptyTitle}</Text>
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 13 }}>
                {failed ? "Check your connection and try again." : CART.emptyBody}
              </Text>
              <TouchableOpacity
                onPress={() => (failed ? void refresh(selectedCurrencyId) : navigateToHomeTab(navigation))}
                style={primaryButtonStyle(colors, { marginTop: 20, paddingHorizontal: 24 })}
              >
                <Text style={primaryButtonTextStyle(colors)}>{failed ? "Try again" : CART.continueShopping}</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View style={panelStyle(colors, { flexDirection: "row", padding: 12, gap: 12 })}>
            <TouchableOpacity
              onPress={() =>
                navigateToProductDetail(navigation, {
                  id: item.product_id,
                  slug: item.product_slug,
                })
              }
              style={{
                width: 80,
                height: 80,
                borderRadius: RADIUS.sm,
                overflow: "hidden",
                backgroundColor: colors.bgMuted ?? colors.surface,
              }}
            >
              <RemoteImage
                uri={item.primary_image ?? item.product_image}
                containerStyle={{ flex: 1 }}
                accessibilityLabel={item.product_name}
              />
            </TouchableOpacity>
            <View style={{ flex: 1, minWidth: 0 }}>
              <TouchableOpacity
                onPress={() =>
                  navigateToProductDetail(navigation, {
                    id: item.product_id,
                    slug: item.product_slug,
                  })
                }
              >
                <Text style={{ fontWeight: "600", color: colors.text, fontSize: 14 }} numberOfLines={2}>
                  {item.product_name}
                </Text>
              </TouchableOpacity>
              <Text style={{ color: colors.accent, marginTop: 6, fontSize: 13, fontWeight: "700" }}>
                {fmt(item.price_tzs)}
                <Text style={{ color: colors.muted, fontWeight: "400" }}> each</Text>
              </Text>
              {Number(item.quantity) < minimumOrderQuantity(item) ? (
                <View style={{ marginTop: 8, gap: 4 }}>
                  <Text style={{ color: colors.dangerText }}>Minimum order: {minimumOrderQuantity(item)} units</Text>
                  {canOrderMinimum(item) ? (
                    <TouchableOpacity onPress={() => void updateItem(item.id, minimumOrderQuantity(item))}>
                      <Text style={{ color: colors.accent, fontWeight: "700" }}>Set to minimum</Text>
                    </TouchableOpacity>
                  ) : <Text style={{ color: colors.muted }}>Remove this item to continue.</Text>}
                </View>
              ) : null}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
                <View style={qtyControlStyle(colors)}>
                  <TouchableOpacity
                    onPress={() => {
                      void hapticLight();
                      void updateItem(item.id, Number(item.quantity) - 1);
                    }}
                    disabled={Number(item.quantity) <= minimumOrderQuantity(item)}
                    accessibilityLabel="Fewer"
                    style={[qtyBtnStyle(), Number(item.quantity) <= minimumOrderQuantity(item) ? { opacity: 0.3 } : null]}
                  >
                    <Text style={{ fontWeight: "700", color: colors.text }}>−</Text>
                  </TouchableOpacity>
                  <Text style={{ fontWeight: "700", color: colors.text, minWidth: 28, textAlign: "center" }}>
                    {item.quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      void hapticLight();
                      void updateItem(item.id, Number(item.quantity) + 1);
                    }}
                    style={qtyBtnStyle()}
                  >
                    <Text style={{ fontWeight: "700", color: colors.text }}>+</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ fontWeight: "700", color: colors.text, fontSize: 14 }}>
                  {fmt((item.price_tzs ?? 0) * item.quantity)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  void hapticLight();
                  void removeItem(item.id);
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, alignSelf: "flex-start" }}
              >
                <Ionicons name="trash-outline" size={16} color={colors.dangerText} />
                <Text style={{ color: colors.dangerText, fontWeight: "700", fontSize: 13 }}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={
          items.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              <View style={panelStyle(colors, { padding: 14 })}>
                <Text style={{ fontWeight: "700", color: colors.text, marginBottom: 10 }}>Promo code</Text>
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
                    <Text style={{ color: "#16a34a", marginTop: 8, fontWeight: "600", fontSize: 13 }}>
                      − {fmt(couponResult.discount_tzs ?? 0)} applied
                    </Text>
                    <TouchableOpacity onPress={clearCoupon} style={{ marginTop: 6 }}>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>Remove coupon</Text>
                    </TouchableOpacity>
                  </>
                ) : null}
              </View>

              <View style={panelStyle(colors, { padding: 14, marginTop: 12 })}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: colors.muted, fontSize: 14 }}>Subtotal</Text>
                  <Text style={{ color: colors.text, fontWeight: "600" }}>{fmt(subtotalTzs)}</Text>
                </View>
                {discountTzs > 0 ? (
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
                    <Text style={{ color: "#16a34a", fontSize: 14 }}>Discount</Text>
                    <Text style={{ color: "#16a34a", fontWeight: "600" }}>− {fmt(discountTzs)}</Text>
                  </View>
                ) : null}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginTop: 12,
                    paddingTop: 12,
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  }}
                >
                  <Text style={{ fontWeight: "700", color: colors.text, fontSize: 16 }}>{CART.estimatedTotal}</Text>
                  <Text style={{ fontWeight: "700", color: colors.accent, fontSize: 16 }}>{fmt(totalTzs)}</Text>
                </View>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 8 }}>Shipping calculated at checkout</Text>
              </View>

              <TouchableOpacity
                onPress={goCheckout}
                disabled={belowMinimum}
                style={primaryButtonStyle(colors, { marginTop: 16, opacity: belowMinimum ? 0.55 : 1 })}
              >
                <Text style={primaryButtonTextStyle(colors)}>{CART.proceedToCheckout}</Text>
              </TouchableOpacity>

              {!token ? (
                <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 12, lineHeight: 18 }}>
                  {CART.checkoutSignInRequired}{" "}
                  <Text
                    onPress={() => navigateToLogin(navigation, { next: "Checkout" })}
                    style={{ color: colors.accent, fontWeight: "700" }}
                  >
                    {CART.guestCheckoutSignIn}
                  </Text>
                </Text>
              ) : null}
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
