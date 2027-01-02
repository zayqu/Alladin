import React from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text, TextInput } from "../components/Text";
import { useHeaderHeight } from "@react-navigation/elements";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { Ionicons } from "@expo/vector-icons";
import { SummaryRow } from "../components/shop/Rows";
import RemoteImage from "../components/RemoteImage";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import ListPicker from "../components/shop/ListPicker";
import { useCartStore } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useAppTheme } from "../hooks/useAppTheme";
import { useFormatMoney } from "../hooks/useFormatMoney";
import { chargeNote } from "@shared/settlement.js";
import { useToastStore } from "../stores/toastStore";
import { openPayment } from "../utils/openPayment";
import { clearCheckoutDraft, readAttempt, readCheckoutDraft, saveAttempt, saveOrderReceipt } from "../utils/checkoutDraft";
import {
  navigateToCart,
  navigateToPrivacyPolicy,
  navigateToStack,
} from "../navigation/getRootNavigation";
import { useRequireAuth } from "../navigation/useRequireAuth";
import {
  inputStyle,
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  sectionTitleStyle,
  RADIUS,
} from "../theme/ui";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { BUY_NOW, CART, CHECKOUT, ORDERS_PAUSED, PRIVACY, ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { REQUESTS } from "@shared/requests.js";
import { TERMS } from "@shared/help.js";
import { AGENT_FIELDS, EMPTY_AGENT, OWN_AGENT, SHIPPING, SHIPPING_CHOICES, shippingConsent, shippingLabel, shippingPayload, shippingSpeeds } from "@shared/shipping.js";
import { clearCheckoutForm, readCheckoutForm, saveCheckoutForm } from "@shared/checkoutForm.js";
import { ALREADY_PLACED, NO_ANSWER, basketOf, checkoutAttempt, reviewedBasket } from "@shared/checkoutAttempt.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "../stores/privacyPolicyStore";

/** An accepted price is bought like "Buy now", but the server brings its line. */
const NO_ITEMS = [];

const accountPhone = (user) => (user?.phone ? `${user.country_code ?? ""}${user.phone}` : "");

const paymentIcon = (value) => (/paypal/i.test(value) ? "logo-paypal" : /bank|transfer|manual/i.test(value) ? "business-outline" : "phone-portrait-outline");

function Section({ title, children, colors }) {
  return (
    <View style={{ marginBottom: 28 }}>
      <Text style={sectionTitleStyle(colors)}>{title}</Text>
      {children}
    </View>
  );
}

/** One option of a list where the customer picks one. */
function Choice({ choice, icon, selected, onSelect, colors }) {
  return (
    <TouchableOpacity
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      style={{ marginTop: 10, padding: 14, minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: selected ? colors.accentInk : colors.borderStrong, backgroundColor: colors.bgElevated }}
    >
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? colors.accentInk : colors.muted} />
      {icon ? <Ionicons name={icon} size={20} color={colors.text} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text }}>{choice.label}</Text>
        {choice.hint ? <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2, lineHeight: 18 }}>{choice.hint}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function Tick({ checked, onChange, colors, children }) {
  return (
    <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 14 }}>
      <View style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: checked ? colors.accent : colors.borderStrong, backgroundColor: checked ? colors.accent : "transparent", alignItems: "center", justifyContent: "center", marginTop: 1 }}>
        {checked ? <Text style={{ color: colors.btnOnPrimary, fontWeight: "700", fontSize: 13 }}>✓</Text> : null}
      </View>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, flex: 1 }}>{children}</Text>
    </TouchableOpacity>
  );
}

export default function CheckoutScreen({ navigation, route }) {
  const headerHeight = useHeaderHeight();
  const authed = useRequireAuth(navigation, { nextScreen: "Checkout", nextParams: route.params });
  const user = useUserStore((s) => s.user);
  const { items: cartItems, fetchCart, guestToken, combined } = useCartStore();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;
  const fmt = useFormatMoney();
  const { colors } = useAppTheme();

  const state = route.params ?? {};
  // "Buy now" brings its own products; otherwise the cart is what is bought.
  const quote = state.quote;
  const buyNow = quote ? NO_ITEMS : state.buyNow;
  const [buyNowItems, setBuyNowItems] = React.useState([]);
  const [reloads, setReloads] = React.useState(0);
  const items = buyNow ? buyNowItems : cartItems;

  const [savedForm] = React.useState(() => readCheckoutForm(user?.id));
  const [form, setForm] = React.useState(savedForm ?? {
    customer_name: user?.name ?? "",
    customer_phone: accountPhone(user),
    customer_email: user?.email ?? "",
    shipping_address_line1: "",
    shipping_city: "",
    shipping_region: "",
    shipping_country: "",
    shipping_notes: "",
    shipping_by: "alladin",
    ...EMPTY_AGENT,
    payment_method: "",
  });
  const ownAgent = form.shipping_by === OWN_AGENT;
  const [shippingUnderstood, setShippingUnderstood] = React.useState(false);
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
  const [couponCode, setCouponCode] = React.useState(state.couponCode ?? "");
  const [couponDiscountTzs, setCouponDiscountTzs] = React.useState(state.discountTzs ?? 0);
  const [couponError, setCouponError] = React.useState("");
  const [couponBusy, setCouponBusy] = React.useState(false);
  const draftCouponAutoApplied = React.useRef(false);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const brand = useStoreThemeStore((s) => s.brand);
  const speeds = shippingSpeeds(brand);
  const speed = form.shipping_speed || "normal";
  const ordersPaused = brand.orders_paused;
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
      if (draft?.couponCode && !state.couponCode && !buyNow) {
        setCouponCode(draft.couponCode);
      }
    })();
  }, [state.couponCode, buyNow]);

  const cartChecked = React.useRef(false);
  React.useEffect(() => {
    if (!authed) return;
    if (!buyNow) {
      // Never start paying from a cart we could not check: the cart screen says so and tries again.
      void fetchCart(selectedCurrencyId, { silent: true }).then((loaded) => {
        if (loaded || cartChecked.current) setCartLoading(false);
        else navigateToCart(navigation);
        cartChecked.current = true;
      });
      return;
    }
    let current = true;
    http
      .post("/v1/getBuyNow", { ...(quote ? { quote_id: quote } : { items: buyNow }), currency_id: selectedCurrencyId ?? undefined })
      .then(({ data }) => {
        if (!current) return;
        setBuyNowItems(data.items);
        setCartLoading(false);
      })
      .catch((e) => {
        if (!current) return;
        useToastStore.getState().show(e?.response?.data?.error ?? e?.response?.data?.message ?? BUY_NOW.failed);
        navigation.goBack();
      });
    return () => { current = false; };
  }, [authed, buyNow, quote, fetchCart, selectedCurrencyId, navigation, reloads]);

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
    if (savedForm) return;
    setForm((f) => ({
      ...f,
      customer_name: user?.name ?? f.customer_name,
      customer_phone: accountPhone(user) || f.customer_phone,
      customer_email: user?.email ?? f.customer_email,
    }));
  }, [user, savedForm]);

  const [fieldErrors, setFieldErrors] = React.useState({});
  const [delivery, setDelivery] = React.useState({ countries: [] });
  const scrollRef = React.useRef(null);
  const contentRef = React.useRef(null);
  const fieldRefs = React.useRef({});
  const keepRef = (key) => (node) => { fieldRefs.current[key] = node; };

  /** Marks what is missing and goes to the highest one on the page. */
  const showProblems = (problems) => {
    setFieldErrors(problems);
    const places = Object.keys(problems).map((key) => fieldRefs.current[key]).filter((node) => node && contentRef.current)
      .map((node) => new Promise((resolve) => node.measureLayout(contentRef.current, (x, y) => resolve({ node, y }), () => resolve(null))));
    void Promise.all(places).then((found) => {
      const first = found.filter(Boolean).sort((a, b) => a.y - b.y)[0];
      scrollRef.current?.scrollTo({ y: Math.max(0, (first?.y ?? 0) - 32), animated: true });
      first?.node.focus?.();
    });
  };

  // Lists come from the server. A returning customer starts with their last address, others with the country they are in.
  const countryChosen = React.useRef(Boolean(savedForm));
  React.useEffect(() => {
    if (!user) return;
    http
      .get("/v1/getDeliveryOptions", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
      .then(({ data }) => {
        setDelivery({ countries: data.countries });
        if (data.last_agent) {
          setForm((f) => (f.agent_name ? f : { ...f, ...Object.fromEntries(Object.entries(data.last_agent).map(([k, v]) => [k, v ?? ""])) }));
        }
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

  const subtotalTzs = items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
  const discountTzs = couponDiscountTzs;
  const totalTzs = Math.max(0, subtotalTzs - discountTzs);

  const couponFor = React.useRef(null);
  const applyCoupon = React.useCallback(
    async (codeOverride, quiet = false) => {
      const trimmed = (codeOverride ?? couponCode).trim();
      if (!trimmed) return;
      couponFor.current = subtotalTzs;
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
        if (!quiet) useToastStore.getState().show("Coupon applied");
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

  // Another number of pieces or another price: the coupon is worked out again.
  React.useEffect(() => {
    if (!(couponDiscountTzs > 0) || couponFor.current === null || couponFor.current === subtotalTzs || !(subtotalTzs > 0)) return;
    const timer = setTimeout(() => void applyCoupon(couponCode, true), 0);
    return () => clearTimeout(timer);
  }, [subtotalTzs, couponDiscountTzs, couponCode, applyCoupon]);

  const submit = async () => {
    if (items.length === 0) {
      navigateToCart(navigation);
      return;
    }
    const needed = [["customer_name"], ["customer_phone"], ...(ownAgent ? AGENT_FIELDS.filter((f) => !f.optional).map((f) => [f.key, f.error]) : [["shipping_country"], ["shipping_city"], ["shipping_address_line1"]])];
    const problems = Object.fromEntries(needed.filter(([key]) => !String(form[key] ?? "").trim()).map(([key, errorKey = key]) => [errorKey, key === "shipping_country" ? CHECKOUT.country : CHECKOUT.needed]));
    if (!ownAgent && !shippingUnderstood) problems.understood = SHIPPING.consentRequired;
    if (mustAcceptPolicy && !policyAccepted) problems.policy = PRIVACY.checkoutRequired;
    if (Object.keys(problems).length) {
      showProblems(problems);
      return;
    }
    if (couponCode.trim() && couponError) {
      Alert.alert("Checkout", "Fix or remove the coupon before continuing.");
      return;
    }
    setLoading(true);
    const attempt = checkoutAttempt(await readAttempt(), basketOf({ userId: user?.id, items, quote, coupon: couponCode }));
    await saveAttempt(attempt);
    try {
      const { data } = await http.post(
        "/v1/checkout",
        {
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email?.trim() || undefined,
          ...shippingPayload(form, brand),
          shipping_notes: form.shipping_notes || undefined,
          notes: form.shipping_notes || undefined,
          payment_method: form.payment_method,
          from_app: true,
          currency_id: selectedCurrencyId,
          items: quote ? undefined : buyNow,
          quote_id: quote,
          checkout_key: attempt.key,
          ...(quote ? {} : reviewedBasket(items, totalTzs)),
          coupon_code: couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
          privacy_policy_accepted: mustAcceptPolicy ? policyAccepted : undefined,
        }
      );
      orderPlaced.current = true;
      await saveAttempt(null);
      if (data.already_placed) Alert.alert("Checkout", ALREADY_PLACED);
      clearCheckoutForm();
      await saveOrderReceipt(data.order);
      if (!buyNow) await clearCheckoutDraft();
      const payment = data.payment ?? {};
      if (payment.switched_from) {
        useToastStore.getState().show(payment.checkout_url ? ORDER_CONFIRM.switchedMethod : ORDER_CONFIRM.switchedToManual);
      }
      if (payment.checkout_url) await openPayment(payment.checkout_url);
      navigation.replace("OrderConfirm", { orderId: data.order.id });
      if (payment.checkout_url) return;
      void fetchCart(selectedCurrencyId, { silent: true });
    } catch (e) {
      const code = e?.response?.data?.code;
      if (code === "payment_method_unavailable") void loadPaymentMethods();
      if (code === "coupon_problem") {
        setCouponDiscountTzs(0);
        setCouponError(e.response.data.error);
      }
      if (code === "basket_changed") {
        if (e.response.data.discount_tzs !== undefined) setCouponDiscountTzs(Number(e.response.data.discount_tzs));
        if (buyNow) setReloads((n) => n + 1);
        else void fetchCart(selectedCurrencyId, { silent: true });
      }
      if (e?.response?.data?.errors) {
        showProblems(e.response.data.errors);
      }
      const msg = e?.response ? e.response.data?.error ?? e.response.data?.message ?? "Checkout failed" : NO_ANSWER;
      Alert.alert("Checkout", typeof msg === "string" ? msg : "Checkout failed");
      // The order was saved: continue from there instead of creating a second one.
      const savedOrder = e?.response?.data?.order;
      if (savedOrder?.id) {
        await saveAttempt(null);
        await saveOrderReceipt(savedOrder);
        navigation.replace("OrderConfirm", { orderId: savedOrder.id });
      }
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (buyNow || orderPlaced.current || cartLoading) return;
    if (items.length === 0) {
      navigateToCart(navigation);
    }
  }, [buyNow, cartLoading, items.length, navigation]);

  if (!authed || cartLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  const chargeText = form.payment_method ? chargeNote(form.payment_method, totalTzs, displayCode) : "";

  const tick = (key, save, checked) => {
    save(checked);
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  const errorText = (key) =>
    fieldErrors[key] ? (
      <Text accessibilityRole="alert" style={{ color: colors.dangerText, fontSize: 14, lineHeight: 19, marginTop: 5 }}>{fieldErrors[key]}</Text>
    ) : null;

  const field = (key, placeholder, { style, errorKey = key, ...extra } = {}) => (
    <>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 14 }}>{placeholder}</Text>
      <TextInput
        ref={keepRef(errorKey)}
        style={[inputStyle(colors, { marginTop: 6 }), style, fieldErrors[errorKey] ? { borderColor: colors.dangerText } : null]}
        accessibilityLabel={placeholder}
        placeholderTextColor={colors.muted}
        value={form[key]}
        onChangeText={(t) => { set(key, t); setFieldErrors((e) => ({ ...e, [errorKey]: undefined })); }}
        {...extra}
      />
      {errorText(errorKey)}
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
          {ordersPaused ? <Text accessibilityLiveRegion="polite" style={{ color: colors.text, backgroundColor: colors.accentSoft, borderRadius: RADIUS.md, padding: 14, fontSize: 15, lineHeight: 21, marginBottom: 16 }}>{ORDERS_PAUSED}</Text> : null}
          {!buyNow && combined ? <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>{CART.combined}</Text> : null}
          <View ref={contentRef} collapsable={false}>
            <Section title={SHIPPING.question} colors={colors}>
              {SHIPPING_CHOICES.map((choice) => (
                <Choice key={choice.value} choice={choice} colors={colors} selected={form.shipping_by === choice.value} onSelect={() => { set("shipping_by", choice.value); setFieldErrors({}); }} />
              ))}
              {!ownAgent && speeds.length ? (
                <>
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600", marginTop: 12 }}>{SHIPPING.speed}</Text>
                  {speeds.map((choice) => <Choice key={choice.value} choice={choice} colors={colors} selected={speed === choice.value} onSelect={() => { set("shipping_speed", choice.value); setFieldErrors({}); }} />)}
                  {errorText("shipping_speed")}
                </>
              ) : null}
            </Section>

            <Section title={ownAgent ? "Your details" : "Contact"} colors={colors}>
              {field("customer_name", "Full name")}
              {field("customer_phone", "Phone", { keyboardType: "phone-pad" })}
              {field("customer_email", "Email (optional)", { keyboardType: "email-address", autoCapitalize: "none" })}
            </Section>

            {ownAgent ? (
              <Section title={SHIPPING.agentTitle} colors={colors}>
                {AGENT_FIELDS.map((f) => (
                  <React.Fragment key={f.key}>
                    {field(f.key, f.label, { errorKey: f.error, keyboardType: f.phone ? "phone-pad" : "default" })}
                    {f.hint ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 6 }}>{f.hint}</Text> : null}
                  </React.Fragment>
                ))}
                {field("shipping_notes", "Notes for us (optional)", { multiline: true, style: { minHeight: 72, textAlignVertical: "top" } })}
              </Section>
            ) : (
            <Section title="Delivery address" colors={colors}>
              <View ref={keepRef("shipping_country")} collapsable={false}>
                <ListPicker
                  title="Country"
                  value={form.shipping_country}
                  options={delivery.countries}
                  onChange={(v) => set("shipping_country", v)}
                  invalid={!!fieldErrors.shipping_country}
                  colors={colors}
                />
              </View>
              {errorText("shipping_country")}
              {field("shipping_region", "State / region (optional)")}
              {field("shipping_city", "City or town")}
              {field("shipping_address_line1", "Street, area, house number or landmark")}
              {field("shipping_notes", "Delivery notes (optional)", { multiline: true, style: { minHeight: 72, textAlignVertical: "top" } })}
            </Section>
            )}

            <Section title="Pay with" colors={colors}>
              {paymentError ? (
                <TouchableOpacity accessibilityRole="button" onPress={() => void loadPaymentMethods()}>
                  <Text style={{ color: colors.muted, lineHeight: 20 }}>{CHECKOUT.paymentMethodsFailed}</Text>
                  <Text style={{ color: colors.text, fontWeight: "600", marginTop: 8 }}>Try again</Text>
                </TouchableOpacity>
              ) : paymentMethods?.length === 0 ? (
                <Text style={{ color: colors.muted, lineHeight: 20 }}>{CHECKOUT.paymentMethodsUnavailable}</Text>
              ) : (
                (paymentMethods ?? []).map((method) => (
                  <Choice key={method.value} choice={method} icon={paymentIcon(method.value)} colors={colors} selected={form.payment_method === method.value} onSelect={() => set("payment_method", method.value)} />
                ))
              )}
            </Section>

            <View style={panelStyle(colors, { padding: 16 })}>
              <Text style={sectionTitleStyle(colors, { marginBottom: 12 })}>Summary</Text>
              {buyNow && cartItems.length > 0 ? <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>{BUY_NOW.cartStays}</Text> : null}
              {items.map((item) => (
                <View key={item.id} style={{ flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 10 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: RADIUS.sm,
                      overflow: "hidden",
                      backgroundColor: colors.bgMuted ?? colors.surface,
                    }}
                  >
                    <RemoteImage uri={item.primary_image ?? item.product_image} width={64} resizeMode="contain" containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }} accessibilityLabel={item.product_name} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 14, fontWeight: "500", color: colors.text }} numberOfLines={2}>
                      {item.product_name}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>Qty {item.quantity}</Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.text }}>
                    {item.price_tzs > 0 ? fmt(item.price_tzs * item.quantity) : CART.noPrice}
                  </Text>
                </View>
              ))}
              {quote ? <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginVertical: 8 }}>{REQUESTS.fixedLine}</Text> : <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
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
              </View>}
              {couponError ? <Text style={{ color: colors.dangerText, fontSize: 12, marginBottom: 8 }}>{couponError}</Text> : null}
              <SummaryRow colors={colors} label="Subtotal" value={fmt(subtotalTzs)} />
              {discountTzs > 0 && couponCode.trim() ? (
                <SummaryRow colors={colors} label={`Coupon (${couponCode.trim()})`} value={`− ${fmt(discountTzs)}`} valueColor={colors.success} />
              ) : null}
              <SummaryRow colors={colors} label={shippingLabel({ shipping_speed: !ownAgent && speeds.length ? speed : null })} value={ownAgent ? "By your agent" : "Not included"} />
              <SummaryRow colors={colors} label="Import duties and taxes" value="Not included" />
              <SummaryRow colors={colors} total label="To pay now" value={fmt(totalTzs)} />
              {chargeText ? <Text style={{ color: colors.text, fontSize: 14, fontWeight: "500", lineHeight: 20, marginTop: 8 }}>{chargeText}</Text> : null}
            </View>

            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 14 }}>
              {brand.has_terms ? <>{TERMS.agree} <Text onPress={() => navigateToStack(navigation, "Terms")} accessibilityRole="link" style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}>{TERMS.title.toLowerCase()}</Text>. </> : "By placing your order you agree to pay the amount shown. "}Import duties and taxes are not included.
            </Text>

            {ownAgent ? null : (
              <View ref={keepRef("understood")} collapsable={false}>
                <Tick checked={shippingUnderstood} onChange={(v) => tick("understood", setShippingUnderstood, v)} colors={colors}>{shippingConsent(brand, speed)}</Tick>
                {errorText("understood")}
              </View>
            )}
            {mustAcceptPolicy ? (
              <View ref={keepRef("policy")} collapsable={false}>
                <Tick checked={policyAccepted} onChange={(v) => tick("policy", setPolicyAccepted, v)} colors={colors}>
                  {PRIVACY.checkoutCheckbox}{" "}
                  <Text onPress={() => navigateToPrivacyPolicy(navigation)} style={{ color: colors.text, fontWeight: "600", textDecorationLine: "underline" }}>{PRIVACY.policyLinkLabel}</Text>.
                </Tick>
                {errorText("policy")}
              </View>
            ) : null}
          </View>
        </ScrollView>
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
            onPress={() => void submit()}
            disabled={loading || !form.payment_method}
            style={primaryButtonStyle(colors, { opacity: loading || !form.payment_method ? 0.55 : 1 })}
          >
            <Text style={primaryButtonTextStyle(colors)}>{loading ? "Placing order…" : /transfer/.test(form.payment_method) ? "Place order" : `Pay ${fmt(totalTzs)}`}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
