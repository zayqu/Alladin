import React from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import RemoteImage from "../components/RemoteImage";
import ListPicker from "../components/shop/ListPicker";
import { useCartStore } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { formatMoney } from "../utils/formatMoney";
import { useToastStore } from "../stores/toastStore";
import { openPayment } from "../utils/openPayment";
import { clearCheckoutDraft, readCheckoutDraft, saveOrderReceipt } from "../utils/checkoutDraft";
import {
  navigateToCart,
  navigateToPrivacyPolicy,
} from "../navigation/getRootNavigation";
import { useRequireAuth } from "../navigation/useRequireAuth";
import {
  inputStyle,
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  screenSubtitleStyle,
  screenTitleStyle,
} from "../theme/ui";
import { CHECKOUT, PRIVACY, ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { parseShippingQuote } from "@shared/shippingQuote.js";
import { clearCheckoutForm, readCheckoutForm, saveCheckoutForm } from "@shared/checkoutForm.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "../stores/privacyPolicyStore";

const fmt = (amount) => formatMoney(amount, { code: "TZS" });

const accountPhone = (user) => (user?.phone ? `${user.country_code ?? ""}${user.phone}` : "");

function Section({ title, children, colors }) {
  return (
    <View style={panelStyle(colors, { padding: 16, marginBottom: 14 })}>
      <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text, marginBottom: 12 }}>{title}</Text>
      {children}
    </View>
  );
}

export default function CheckoutScreen({ navigation, route }) {
  const headerHeight = useHeaderHeight();
  const authed = useRequireAuth(navigation, { nextScreen: "Checkout", nextParams: route.params });
  const user = useUserStore((s) => s.user);
  const { items, cart, fetchCart, guestToken } = useCartStore();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const { colors } = useAppTheme();

  const state = route.params ?? {};

  const [savedForm] = React.useState(() => readCheckoutForm(user?.id));
  const [form, setForm] = React.useState(savedForm ?? {
    customer_name: user?.name ?? "",
    customer_phone: accountPhone(user),
    customer_email: user?.email ?? "",
    shipping_address_line1: "",
    shipping_city: "",
    shipping_region: "",
    shipping_country: "Tanzania",
    shipping_notes: "",
    payment_method: "",
    shipping_fee_tzs: "0",
  });
  const [loading, setLoading] = React.useState(false);
  const [cartLoading, setCartLoading] = React.useState(true);
  // The cart empties once the order is placed; that must not send the customer back to it.
  const orderPlaced = React.useRef(false);

  // Going back to the cart must not lose what the customer typed.
  const edited = React.useRef(Boolean(savedForm));
  React.useEffect(() => {
    if (edited.current && !orderPlaced.current) saveCheckoutForm(user?.id, form);
  }, [form, user?.id]);
  const [paymentMethods, setPaymentMethods] = React.useState(null);
  const [paymentError, setPaymentError] = React.useState(false);
  const [milestones, setMilestones] = React.useState([]);
  const [couponCode, setCouponCode] = React.useState(state.couponCode ?? "");
  const [couponDiscountTzs, setCouponDiscountTzs] = React.useState(state.discountTzs ?? 0);
  const [couponError, setCouponError] = React.useState("");
  const [couponBusy, setCouponBusy] = React.useState(false);
  const draftCouponAutoApplied = React.useRef(false);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  // Acceptance is required when a policy is published and either the user is a
  // guest, or a signed-in user hasn't accepted the current version yet.
  const policyPublished = Number(policy?.version ?? 0) > 0;
  const mustAcceptPolicy = policyPublished && userNeedsPolicyAcceptance(policy, user);

  React.useEffect(() => {
    void (async () => {
      const draft = await readCheckoutDraft();
      if (draft?.couponCode && !state.couponCode) {
        setCouponCode(draft.couponCode);
      }
    })();
  }, [state.couponCode]);

  React.useEffect(() => {
    void fetchCart(selectedCurrencyId, { silent: true }).finally(() => setCartLoading(false));
  }, [fetchCart, selectedCurrencyId]);

  const loadPaymentMethods = React.useCallback(
    () =>
      http
        .get("/v1/getPaymentMethodsPublic")
        .then((r) => {
          const methods = r.data.payment_methods ?? [];
          setPaymentError(false);
          setPaymentMethods(methods);
          setForm((f) => ({
            ...f,
            payment_method: methods.some((m) => m.value === f.payment_method) ? f.payment_method : (methods[0]?.value ?? ""),
          }));
        })
        .catch(() => setPaymentError(true)),
    []
  );

  React.useEffect(() => {
    void loadPaymentMethods();
  }, [loadPaymentMethods]);

  React.useEffect(() => {
    http
      .get("/v1/getShippingLocationsPublic")
      .then((r) => setMilestones(r.data.shipping_locations ?? []))
      .catch(() => setMilestones([]));
  }, []);

  React.useEffect(() => {
    if (savedForm) return;
    setForm((f) => ({
      ...f,
      customer_name: user?.name ?? f.customer_name,
      customer_phone: accountPhone(user) || f.customer_phone,
      customer_email: user?.email ?? f.customer_email,
    }));
  }, [user, savedForm]);

  const [fieldErrors, setFieldErrors] = React.useState({});
  const [delivery, setDelivery] = React.useState({ countries: ["Tanzania"], regions: {} });
  const regions = delivery.regions[form.shipping_country];
  const scrollRef = React.useRef(null);

  // Lists come from the server. A returning customer starts with their last address, others with the country they are in.
  const countryChosen = React.useRef(Boolean(savedForm));
  React.useEffect(() => {
    if (!user) return;
    http
      .get("/v1/getDeliveryOptions", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
      .then(({ data }) => {
        setDelivery({ countries: data.countries, regions: data.regions ?? {} });
        const start = data.last ?? (data.country ? { shipping_country: data.country } : null);
        if (!start || countryChosen.current) return;
        setForm((f) => (f.shipping_address_line1 ? f : { ...f, ...Object.fromEntries(Object.entries(start).map(([k, v]) => [k, v ?? ""])) }));
      })
      .catch(() => {});
  }, [user]);

  const set = (k, v) => {
    edited.current = true;
    if (k === "shipping_country") countryChosen.current = true;
    setForm((f) => ({ ...f, [k]: v, ...(k === "shipping_country" ? { shipping_region: "" } : {}) }));
    setFieldErrors((e) => ({ ...e, [k]: undefined }));
  };

  const subtotalTzs =
    cart?.subtotal_tzs ?? items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
  const discountTzs = couponDiscountTzs;
  const shippingFee = parseShippingQuote(form.shipping_fee_tzs);
  const totalTzs = Math.max(0, subtotalTzs + (shippingFee ?? 0) - discountTzs);

  const applyCoupon = React.useCallback(
    async (codeOverride) => {
      const trimmed = (codeOverride ?? couponCode).trim();
      if (!trimmed) return;
      setCouponBusy(true);
      setCouponError("");
      try {
        let hdr = guestToken ?? useCartStore.getState().guestToken;
        if (!hdr) {
          await fetchCart(selectedCurrencyId, { silent: true });
          hdr = useCartStore.getState().guestToken;
        }
        const { data } = await http.post(
          "/v1/applyCoupon",
          { code: trimmed, subtotal_tzs: subtotalTzs },
          { headers: hdr ? { "X-Guest-Token": hdr } : {} }
        );
        setCouponDiscountTzs(Number(data.discount_tzs ?? 0));
        useToastStore.getState().show("Coupon applied");
      } catch (e) {
        setCouponDiscountTzs(0);
        setCouponError(e?.response?.data?.error ?? "Invalid coupon");
      } finally {
        setCouponBusy(false);
      }
    },
    [couponCode, guestToken, fetchCart, selectedCurrencyId, subtotalTzs]
  );

  React.useEffect(() => {
    if (draftCouponAutoApplied.current || cartLoading || items.length === 0) return;
    void (async () => {
      const draft = await readCheckoutDraft();
      const trimmed = couponCode.trim();
      if (!draft?.couponCode || draft.couponCode !== trimmed) {
        draftCouponAutoApplied.current = true;
        return;
      }
      draftCouponAutoApplied.current = true;
      void applyCoupon(trimmed);
    })();
  }, [cartLoading, items.length, couponCode, applyCoupon]);

  const submit = async () => {
    if (shippingFee === null) {
      Alert.alert("Checkout", "Enter a valid shipping fee in TZS.");
      return;
    }
    if (items.length === 0) {
      navigateToCart(navigation);
      return;
    }
    if (!form.customer_name.trim() || !form.customer_phone.trim() || !form.shipping_address_line1.trim() || !form.shipping_city.trim()) {
      Alert.alert("Checkout", "Please fill in name, phone, address, and city.");
      return;
    }
    if (regions && !form.shipping_region) {
      setFieldErrors((e) => ({ ...e, shipping_region: "Choose your region." }));
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (couponCode.trim() && couponError) {
      Alert.alert("Checkout", "Fix or remove the coupon before continuing.");
      return;
    }
    if (mustAcceptPolicy && !policyAccepted) {
      Alert.alert("Checkout", PRIVACY.checkoutRequired);
      return;
    }
    setLoading(true);
    try {
      await fetchCart(selectedCurrencyId, { silent: true });
      const { data } = await http.post(
        "/v1/checkout",
        {
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email?.trim() || undefined,
          shipping_address_line1: form.shipping_address_line1,
          shipping_city: form.shipping_city,
          shipping_region: form.shipping_region || undefined,
          shipping_country: form.shipping_country || "Tanzania",
          shipping_notes: form.shipping_notes || undefined,
          notes: form.shipping_notes || undefined,
          payment_method: form.payment_method,
          from_app: true,
          shipping_fee_tzs: shippingFee,
          currency_id: selectedCurrencyId,
          coupon_code: couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
          privacy_policy_accepted: mustAcceptPolicy ? policyAccepted : undefined,
        }
      );
      orderPlaced.current = true;
      clearCheckoutForm();
      await saveOrderReceipt(data.order);
      await clearCheckoutDraft();
      const payment = data.payment ?? {};
      if (payment.switched_from) {
        useToastStore.getState().show(payment.checkout_url ? ORDER_CONFIRM.switchedMethod : ORDER_CONFIRM.switchedToManual);
      }
      if (payment.checkout_url) await openPayment(payment.checkout_url);
      navigation.replace("OrderConfirm", { orderId: data.order.id });
      if (payment.checkout_url) return;
      void fetchCart(selectedCurrencyId, { silent: true });
    } catch (e) {
      if (e?.response?.data?.code === "payment_method_unavailable") void loadPaymentMethods();
      if (e?.response?.data?.errors) {
        setFieldErrors(e.response.data.errors);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      }
      const msg = e?.response?.data?.error ?? e?.response?.data?.message ?? "Checkout failed";
      Alert.alert("Checkout", typeof msg === "string" ? msg : "Checkout failed");
      // The order was saved: continue from there instead of creating a second one.
      const savedOrder = e?.response?.data?.order;
      if (savedOrder?.id) {
        await saveOrderReceipt(savedOrder);
        navigation.replace("OrderConfirm", { orderId: savedOrder.id });
      }
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (orderPlaced.current || cartLoading) return;
    if (items.length === 0) {
      navigation.replace("Tabs", { screen: "CartTab" });
    }
  }, [cartLoading, items.length, navigation]);

  if (!authed || cartLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  const errorText = (key) =>
    fieldErrors[key] ? (
      <Text accessibilityRole="alert" style={{ color: "#dc2626", fontSize: 12, lineHeight: 17, marginTop: 5 }}>{fieldErrors[key]}</Text>
    ) : null;

  const field = (key, placeholder, { style, ...extra } = {}) => (
    <>
      <TextInput
        style={[inputStyle(colors, { marginTop: 10 }), style, fieldErrors[key] ? { borderColor: "#dc2626" } : null]}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={colors.muted}
        value={form[key]}
        onChangeText={(t) => set(key, t)}
        {...extra}
      />
      {errorText(key)}
    </>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <Text style={screenTitleStyle(colors)}>Checkout</Text>
          <Text style={screenSubtitleStyle(colors)}>Review your details and place your order.</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 10 }}>
            <TouchableOpacity onPress={() => navigateToCart(navigation)}>
              <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>← Back to cart</Text>
            </TouchableOpacity>
          </View>

          <View style={{ marginTop: 20 }}>
            <Section title="Contact" colors={colors}>
              {field("customer_name", "Full name *")}
              {field("customer_phone", "Phone *", { keyboardType: "phone-pad" })}
              {field("customer_email", "Email (optional)", { keyboardType: "email-address", autoCapitalize: "none" })}
            </Section>

            <Section title="Delivery address" colors={colors}>
              <ListPicker
                title="Country *"
                value={form.shipping_country}
                options={delivery.countries}
                onChange={(v) => set("shipping_country", v)}
                invalid={!!fieldErrors.shipping_country}
                colors={colors}
              />
              {errorText("shipping_country")}
              {regions ? (
                <>
                  <ListPicker
                    title="Region *"
                    value={form.shipping_region}
                    options={regions}
                    onChange={(v) => set("shipping_region", v)}
                    invalid={!!fieldErrors.shipping_region}
                    colors={colors}
                  />
                  {errorText("shipping_region")}
                </>
              ) : (
                field("shipping_region", "State / region")
              )}
              {field("shipping_city", "City or town *")}
              {field("shipping_address_line1", "Street, area, house number or landmark *")}
              {field("shipping_notes", "Delivery notes (optional)", { multiline: true, style: { minHeight: 72, textAlignVertical: "top" } })}
              <View
                style={{
                  marginTop: 12,
                  padding: 12,
                  backgroundColor: colors.bgMuted ?? colors.surface,
                  borderRadius: 4,
                }}
              >
                <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>
                  {CHECKOUT.shippingQuoteHintMobile}
                </Text>
                {field("shipping_fee_tzs", "Shipping fee (TZS)", { keyboardType: "decimal-pad", style: { marginTop: 10 } })}
              </View>
            </Section>

            {milestones.length > 0 ? (
              <Section title={CHECKOUT.shipmentMilestonesTitle} colors={colors}>
                {milestones.map((m) => (
                  <Text key={m.id} style={{ color: colors.muted, marginTop: 4, fontSize: 13 }}>
                    · {m.name}
                  </Text>
                ))}
              </Section>
            ) : null}

            <Section title="Payment" colors={colors}>
              {paymentError ? (
                <TouchableOpacity accessibilityRole="button" onPress={() => void loadPaymentMethods()}>
                  <Text style={{ color: colors.muted, lineHeight: 20 }}>{CHECKOUT.paymentMethodsFailed}</Text>
                  <Text style={{ color: colors.accent, fontWeight: "600", marginTop: 8 }}>Try again</Text>
                </TouchableOpacity>
              ) : paymentMethods?.length === 0 ? (
                <Text style={{ color: colors.muted, lineHeight: 20 }}>{CHECKOUT.paymentMethodsUnavailable}</Text>
              ) : (
                (paymentMethods ?? []).map((method) => {
                  const selected = form.payment_method === method.value;
                  return (
                    <TouchableOpacity
                      key={method.value}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => set("payment_method", method.value)}
                      style={{
                        marginTop: 8,
                        padding: 14,
                        borderRadius: 4,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: selected ? colors.accent : colors.muted,
                        backgroundColor: selected ? `${colors.accent}14` : "transparent",
                      }}
                    >
                      <Text style={{ fontWeight: "600", color: colors.text }}>{method.label}</Text>
                      {method.hint ? (
                        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>{method.hint}</Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </Section>

            <View style={panelStyle(colors, { padding: 16 })}>
              <Text style={{ fontWeight: "700", color: colors.text, marginBottom: 10 }}>Order summary</Text>
              {items.map((item) => (
                <View key={item.id} style={{ flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 10 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 4,
                      overflow: "hidden",
                      backgroundColor: colors.bgMuted ?? colors.surface,
                    }}
                  >
                    <RemoteImage uri={item.primary_image ?? item.product_image} containerStyle={{ flex: 1 }} accessibilityLabel={item.product_name} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.text }} numberOfLines={2}>
                      {item.product_name}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>Qty {item.quantity}</Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                    {fmt((item.price_tzs ?? 0) * item.quantity)}
                  </Text>
                </View>
              ))}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                <TextInput
                  value={couponCode}
                  onChangeText={(t) => {
                    setCouponCode(t.toUpperCase());
                    setCouponError("");
                    setCouponDiscountTzs(0);
                  }}
                  placeholder="Promo code"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                  style={inputStyle(colors, { flex: 1 })}
                />
                <TouchableOpacity
                  onPress={() => void applyCoupon()}
                  disabled={couponBusy || !couponCode.trim()}
                  style={primaryButtonStyle(colors, { paddingHorizontal: 16, opacity: couponBusy || !couponCode.trim() ? 0.5 : 1 })}
                >
                  <Text style={primaryButtonTextStyle(colors)}>{couponBusy ? "…" : "Apply"}</Text>
                </TouchableOpacity>
              </View>
              {couponError ? <Text style={{ color: colors.dangerText, fontSize: 12, marginBottom: 8 }}>{couponError}</Text> : null}
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: colors.muted, fontSize: 14 }}>Subtotal</Text>
                <Text style={{ color: colors.text }}>{fmt(subtotalTzs)}</Text>
              </View>
              {discountTzs > 0 && couponCode.trim() ? (
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
                  <Text style={{ color: "#16a34a", fontSize: 14 }}>Coupon ({couponCode.trim()})</Text>
                  <Text style={{ color: "#16a34a" }}>− {fmt(discountTzs)}</Text>
                </View>
              ) : null}
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
                <Text style={{ color: colors.muted, fontSize: 14 }}>Shipping</Text>
                <Text style={{ color: colors.text }}>{shippingFee === null ? "—" : fmt(shippingFee)}</Text>
              </View>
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
                <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>Total</Text>
                <Text style={{ fontWeight: "700", fontSize: 16, color: colors.accent }}>{fmt(totalTzs)}</Text>
              </View>
            </View>

            <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 12, textAlign: "center" }}>
              By placing your order you agree to our delivery and payment terms.
            </Text>

            {mustAcceptPolicy ? (
              <TouchableOpacity
                onPress={() => setPolicyAccepted((v) => !v)}
                style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 14 }}
              >
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 5,
                    borderWidth: StyleSheet.hairlineWidth * 2,
                    borderColor: policyAccepted ? colors.accent : colors.border,
                    backgroundColor: policyAccepted ? colors.accent : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 1,
                  }}
                >
                  {policyAccepted ? (
                    <Text style={{ color: colors.btnOnPrimary ?? "#fff", fontWeight: "700", fontSize: 13 }}>✓</Text>
                  ) : null}
                </View>
                <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, flex: 1 }}>
                  {PRIVACY.checkoutCheckbox}{" "}
                  <Text
                    onPress={() => navigateToPrivacyPolicy(navigation)}
                    style={{ color: colors.accent, fontWeight: "700", textDecorationLine: "underline" }}
                  >
                    {PRIVACY.policyLinkLabel}
                  </Text>
                  .
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={() => void submit()}
              disabled={loading || !form.payment_method}
              style={primaryButtonStyle(colors, {
                marginTop: 16,
                opacity: loading || !form.payment_method ? 0.65 : 1,
              })}
            >
              <Text style={primaryButtonTextStyle(colors)}>{loading ? "Placing order…" : "Place order"}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
