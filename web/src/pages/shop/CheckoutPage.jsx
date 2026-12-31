import React from "react";
import { countryChoices } from "@shared/i18n/translate.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { HiOutlineCube } from "react-icons/hi2";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import api from "@/api/http.js";
import toast from "react-hot-toast";
import {
  readCheckoutDraft,
  clearCheckoutDraft,
  saveOrderReceipt,
  readAttempt,
  saveAttempt,
} from "@/utils/checkoutDraft.js";
import { clearBuyNow, readBuyNow } from "@/utils/buyNow.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import PaymentIcon from "@/components/shop/PaymentIcon.jsx";
import PayPalButton from "@/components/shop/PayPalButton.jsx";
import { BUY_NOW, CART, CHECKOUT, PRIVACY, ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { TERMS } from "@shared/help.js";
import AgentFields from "@/components/shop/AgentFields.jsx";
import FieldError from "@/components/shop/FieldError.jsx";
import { EMPTY_AGENT, OWN_AGENT, SHIPPING, SHIPPING_CHOICES, shippingConsent, shippingLabel, shippingPayload, shippingSpeeds } from "@shared/shipping.js";
import { REQUESTS } from "@shared/requests.js";
import { chargeNote, exactTzs } from "@shared/settlement.js";
import { clearCheckoutForm, readCheckoutForm, saveCheckoutForm } from "@shared/checkoutForm.js";
import { ALREADY_PLACED, NO_ANSWER, basketOf, checkoutAttempt, reviewedBasket } from "@shared/checkoutAttempt.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "@/stores/privacyPolicyStore.js";

const accountPhone = (user) => (user?.phone ? `${user.country_code ?? ""}${user.phone}` : "");

/** One option of a list where the customer picks one. */
const Choice = ({ name, choice, selected, onSelect, icon }) => (
  <label
    className="flex cursor-pointer items-center gap-4 border p-4"
    style={{ borderRadius: "var(--radius-md)", borderColor: selected ? "var(--brand-primary)" : "var(--border)", boxShadow: selected ? "inset 0 0 0 1px var(--brand-primary)" : undefined }}
  >
    {icon}
    <span className="flex-1 min-w-0">
      <span className="block font-semibold" style={{ color: "var(--text-primary)" }}>{choice.label}</span>
      {choice.hint ? <span className="mt-0.5 block text-sm" style={{ color: "var(--text-muted)" }}>{choice.hint}</span> : null}
    </span>
    <input type="radio" name={name} value={choice.value} checked={selected} onChange={onSelect} className="h-5 w-5 shrink-0 accent-(--brand-primary)" />
  </label>
);

const CheckoutPage = () => {
  usePageHead("Checkout", { noindex: true });
  const navigate = useNavigate();
  const user = useUserStore((s) => s.user);
  const token = useUserStore((s) => s.token);
  const { items: cartItems, cart, guestToken, getGuestToken, fetchCart, combined } = useCartStore();
  // "Buy now" brings its own products; otherwise the cart is what is bought.
  const buying = useSearchParams()[0].get("buy") === "now";
  const [buyNow] = React.useState(() => (buying ? readBuyNow() : null));
  const [buyNowItems, setBuyNowItems] = React.useState([]);
  const [reloads, setReloads] = React.useState(0);
  const items = buying ? buyNowItems : cartItems;
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;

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
  const [paymentMethods, setPaymentMethods] = React.useState(null);
  const [payPalClientId, setPayPalClientId] = React.useState(null);
  const formRef = React.useRef(null);
  const [paymentError, setPaymentError] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [cartLoading, setCartLoading] = React.useState(true);
  // The cart empties once the order is placed; that must not send the customer back to it.
  const orderPlaced = React.useRef(false);

  // Going back to the cart must not lose what the customer typed.
  const edited = React.useRef(Boolean(savedForm));
  React.useEffect(() => {
    if (edited.current && !orderPlaced.current) saveCheckoutForm(user?.id, form);
  }, [form, user?.id]);
  const [couponCode, setCouponCode] = React.useState(() => (buying ? "" : readCheckoutDraft()?.couponCode ?? ""));
  const [couponDiscountTzs, setCouponDiscountTzs] = React.useState(0);
  const [couponError, setCouponError] = React.useState("");
  const [couponBusy, setCouponBusy] = React.useState(false);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const brand = useStoreThemeStore((s) => s.brand);
  const speeds = shippingSpeeds(brand);
  const speed = form.shipping_speed || "normal";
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
    if (!buying) return;
    if (!buyNow) {
      navigate("/cart", { replace: true });
      return;
    }
    let current = true;
    api
      .post("/api/v1/getBuyNow", { ...(buyNow.quote ? { quote_id: buyNow.quote } : { items: buyNow.items }), currency_id: selectedCurrencyId ?? undefined })
      .then(({ data }) => {
        if (!current) return;
        setBuyNowItems(data.items);
        setCartLoading(false);
      })
      .catch((err) => {
        if (!current) return;
        toast.error(err?.response?.data?.error ?? (err?.response ? err.response.data?.message : null) ?? BUY_NOW.failed);
        navigate(buyNow.from, { replace: true });
      });
    return () => { current = false; };
  }, [buying, buyNow, selectedCurrencyId, navigate, reloads]);

  const cartChecked = React.useRef(false);
  React.useEffect(() => {
    if (buying) return;
    void fetchCart(selectedCurrencyId, { silent: true }).then((loaded) => {
      setCartLoading(false);
      // Never start paying from a cart we could not check: the cart page says so and tries again.
      if (!loaded && !cartChecked.current) navigate("/cart", { replace: true });
      cartChecked.current = true;
    });
  }, [buying, fetchCart, selectedCurrencyId, navigate]);

  const loadPaymentMethods = React.useCallback(
    () =>
      api
        .get("/api/v1/getPaymentMethodsPublic")
        .then((r) => {
          const methods = r.data.payment_methods ?? [];
          setPaymentError(false);
          setPaymentMethods(methods);
          setPayPalClientId(r.data.paypal_client_id ?? null);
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
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setForm((f) => ({
        ...f,
        customer_name: user?.name ?? f.customer_name,
        customer_phone: accountPhone(user) || f.customer_phone,
        customer_email: user?.email ?? f.customer_email,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [user, savedForm]);

  React.useEffect(() => {
    // Only an answer that says the cart is empty sends the customer away, not one still on its way.
    if (buying || orderPlaced.current || cartLoading || !cart || items.length > 0) return;
    navigate("/cart", { replace: true });
  }, [buying, cartLoading, cart, items.length, navigate]);

  const [fieldErrors, setFieldErrors] = React.useState({});
  const [delivery, setDelivery] = React.useState({ countries: [] });

  // Lists come from the server. A returning customer starts with their last address, others with the country they are in.
  const countryChosen = React.useRef(Boolean(savedForm));
  React.useEffect(() => {
    if (!token) return;
    api
      .get("/api/v1/getDeliveryOptions", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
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
  }, [token]);

  const set = (k, v) => {
    edited.current = true;
    if (k === "shipping_country") countryChosen.current = true;
    setForm((f) => ({ ...f, [k]: v, ...(k === "shipping_country" ? { shipping_region: "" } : {}) }));
    setFieldErrors((e) => ({ ...e, [k]: undefined }));
  };
  const invalid = (k) => (fieldErrors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error`, style: { borderColor: "#dc2626" } } : {});

  const subtotalTzs = items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
  const discountTzs = couponDiscountTzs;
  const totalTzs = Math.max(0, subtotalTzs - discountTzs);

  const couponFor = React.useRef(null);
  const applyCouponRequest = React.useCallback(
    async (code, quiet = false) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      couponFor.current = subtotalTzs;
      setCouponBusy(true);
      setCouponError("");
      try {
        const hdrToken = guestToken ?? getGuestToken();
        const { data } = await api.post(
          "/api/v1/applyCoupon",
          { code: trimmed, subtotal_tzs: subtotalTzs },
          { headers: { "X-Guest-Token": hdrToken } }
        );
        setCouponDiscountTzs(Number(data.discount_tzs ?? 0));
        if (!quiet) toast.success("Coupon applied");
      } catch (err) {
        setCouponDiscountTzs(0);
        setCouponError(err?.response?.data?.error ?? "Invalid coupon");
      } finally {
        setCouponBusy(false);
      }
    },
    [subtotalTzs, guestToken, getGuestToken, setCouponError, setCouponDiscountTzs]
  );

  const handleApplyCoupon = React.useCallback(() => {
    void applyCouponRequest(couponCode);
  }, [applyCouponRequest, couponCode]);

  const draftCouponAutoApplied = React.useRef(false);
  React.useEffect(() => {
    if (draftCouponAutoApplied.current || cartLoading || items.length === 0) return;
    const draft = readCheckoutDraft();
    const trimmed = couponCode.trim();
    if (!draft?.couponCode || draft.couponCode !== trimmed) {
      draftCouponAutoApplied.current = true;
      return;
    }
    draftCouponAutoApplied.current = true;
    const timer = window.setTimeout(() => {
      void applyCouponRequest(trimmed);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [cartLoading, items.length, couponCode, applyCouponRequest]);

  // Another number of pieces or another price: the coupon is worked out again.
  React.useEffect(() => {
    if (!(couponDiscountTzs > 0) || couponFor.current === null || couponFor.current === subtotalTzs || !(subtotalTzs > 0)) return;
    const timer = window.setTimeout(() => void applyCouponRequest(couponCode, true), 0);
    return () => window.clearTimeout(timer);
  }, [subtotalTzs, couponDiscountTzs, couponCode, applyCouponRequest]);

  const readyToOrder = () => {
    if (!formRef.current?.reportValidity()) return false;
    if (!ownAgent && !shippingUnderstood) {
      toast.error(SHIPPING.consentRequired);
      return false;
    }
    if (couponCode.trim() && couponError) {
      toast.error("Fix or remove the coupon before continuing");
      return false;
    }
    if (mustAcceptPolicy && !policyAccepted) {
      toast.error(PRIVACY.checkoutRequired);
      return false;
    }
    return true;
  };

  /** Saves the order. With PayPal's window open, returns what it needs; otherwise takes the customer to the next page. */
  const placeOrder = async (inWindow = false) => {
    setLoading(true);
    const hdrToken = guestToken ?? getGuestToken();
    const attempt = checkoutAttempt(readAttempt(), basketOf({ userId: user?.id, items, quote: buyNow?.quote, coupon: couponCode }));
    saveAttempt(attempt);
    try {
      const { data } = await api.post(
        "/api/v1/checkout",
        {
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email?.trim() || undefined,
          guest_email: undefined,
          guest_phone: undefined,
          ...shippingPayload(form, brand),
          shipping_notes: form.shipping_notes || undefined,
          notes: form.shipping_notes || undefined,
          payment_method: form.payment_method,
          currency_id: selectedCurrencyId,
          items: buying && !buyNow.quote ? buyNow.items : undefined,
          quote_id: buyNow?.quote,
          checkout_key: attempt.key,
          ...(buyNow?.quote ? {} : reviewedBasket(items, totalTzs)),
          coupon_code: couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
          privacy_policy_accepted: mustAcceptPolicy ? policyAccepted : undefined,
        },
        { headers: { "X-Guest-Token": hdrToken } }
      );
      orderPlaced.current = true;
      saveAttempt(null);
      if (data.already_placed) toast(ALREADY_PLACED, { duration: 8000 });
      clearCheckoutForm();
      saveOrderReceipt(data.order);
      if (buying) clearBuyNow();
      else clearCheckoutDraft();
      const payment = data.payment ?? {};
      if (inWindow && payment.paypal_order_id) return { orderId: data.order.id, paypalOrderId: payment.paypal_order_id };
      if (payment.checkout_url) {
        if (payment.switched_from) {
          toast(ORDER_CONFIRM.switchedMethod);
          await new Promise((resolve) => window.setTimeout(resolve, 1500));
        }
        window.location.assign(payment.checkout_url);
        return null;
      }
      if (payment.switched_from) toast(ORDER_CONFIRM.switchedToManual, { duration: 6000 });
      navigate(`/order-confirm/${data.order.id}`, { replace: true });
      void fetchCart(selectedCurrencyId, { silent: true });
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === "payment_method_unavailable") void loadPaymentMethods();
      if (code === "coupon_problem") {
        setCouponDiscountTzs(0);
        setCouponError(err.response.data.error);
      }
      if (code === "basket_changed") {
        if (err.response.data.discount_tzs !== undefined) setCouponDiscountTzs(Number(err.response.data.discount_tzs));
        if (buying) setReloads((n) => n + 1);
        else void fetchCart(selectedCurrencyId, { silent: true });
      }
      if (err?.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
        window.setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0);
      }
      const msg = err?.response ? err.response.data?.error ?? err.response.data?.message ?? "Checkout failed" : NO_ANSWER;
      toast.error(typeof msg === "string" ? msg : "Checkout failed", { duration: 8000 });
      // The order was saved: continue from there instead of creating a second one.
      const savedOrder = err?.response?.data?.order;
      if (savedOrder?.id) {
        saveAttempt(null);
        if (buying) clearBuyNow();
        saveOrderReceipt(savedOrder);
        navigate(`/order-confirm/${savedOrder.id}`, { replace: true });
      }
    } finally {
      setLoading(false);
    }
    return null;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (readyToOrder()) void placeOrder();
  };

  const chargeText = form.payment_method ? chargeNote(form.payment_method, totalTzs, displayCode) : "";

  const placeOrderButton = (
    <button
      type="submit"
      disabled={loading || !form.payment_method}
      className="btn-primary w-full py-3.5 disabled:opacity-50"
    >
      {loading ? "Placing order…" : /transfer/.test(form.payment_method) ? "Place order" : `Pay ${form.payment_method === "paypal" ? formatMoneyTzs(totalTzs) : exactTzs(totalTzs)}`}
    </button>
  );

  if (cartLoading) return <PageSpinner />;
  if (items.length === 0) return null;

  return (
    <div className="pb-16">
      <h1 className="store-page-title mb-6">Checkout</h1>
      {!buying && combined ? <StoreNotice className="mb-6" action={<Link to="/cart" className="btn-outline">Open cart</Link>}>{CART.combined}</StoreNotice> : null}

      <form ref={formRef} onSubmit={handleSubmit}>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-10">
          <div className="space-y-6">
            <StorePanel title={SHIPPING.question}>
              <div className="space-y-3" role="radiogroup" aria-label={SHIPPING.question}>
                {SHIPPING_CHOICES.map((choice) => (
                  <Choice key={choice.value} name="shipping_by" choice={choice} selected={form.shipping_by === choice.value} onSelect={() => { set("shipping_by", choice.value); setFieldErrors({}); }} />
                ))}
              </div>
              {!ownAgent && speeds.length ? (
                <div className="mt-5 space-y-3" role="radiogroup" aria-labelledby="shipping-speed">
                  <p id="shipping-speed" className="font-semibold">{SHIPPING.speed}</p>
                  {speeds.map((choice) => <Choice key={choice.value} name="shipping_speed" choice={choice} selected={speed === choice.value} onSelect={() => { set("shipping_speed", choice.value); setFieldErrors({}); }} />)}
                  <FieldError name="shipping_speed" errors={fieldErrors} />
                </div>
              ) : null}
            </StorePanel>

            <StorePanel title={ownAgent ? "Your details" : "Delivery"}>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-full-name" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    Full name *
                  </label>
                  <input
                    id="checkout-full-name"
                    value={form.customer_name}
                    onChange={(e) => set("customer_name", e.target.value)}
                    required
                    autoComplete="name"
                    className="store-input"
                    {...invalid("customer_name")}
                  />
                  <FieldError name="customer_name" errors={fieldErrors} />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    Phone *
                  </label>
                  <input
                    id="checkout-phone"
                    value={form.customer_phone}
                    onChange={(e) => set("customer_phone", e.target.value)}
                    required
                    type="tel"
                    autoComplete="tel"
                    className="store-input"
                    {...invalid("customer_phone")}
                  />
                  <FieldError name="customer_phone" errors={fieldErrors} />
                </div>
              </div>
              <div>
                <label htmlFor="checkout-email" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Email for the invoice and receipt
                </label>
                <input
                  id="checkout-email"
                  value={form.customer_email}
                  onChange={(e) => set("customer_email", e.target.value)}
                  type="email"
                  autoComplete="email"
                  className="store-input"
                />
              </div>
              {ownAgent ? null : (
                <>
              <div>
                <label htmlFor="shipping_country" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Country *
                </label>
                <select
                  id="shipping_country"
                  value={form.shipping_country}
                  onChange={(e) => set("shipping_country", e.target.value)}
                  required
                  autoComplete="country-name"
                  className="store-input"
                  {...invalid("shipping_country")}
                >
                  <option value="">Choose a country</option>
                  {countryChoices(delivery.countries).map((c) => (
                    <option key={c.name} value={c.name}>{c.shown}</option>
                  ))}
                </select>
                <FieldError name="shipping_country" errors={fieldErrors} />
              </div>
              <div>
                <label htmlFor="checkout-address" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Street, area, or landmark *
                </label>
                <input
                  id="checkout-address"
                  value={form.shipping_address_line1}
                  onChange={(e) => set("shipping_address_line1", e.target.value)}
                  required
                  autoComplete="address-line1"
                  placeholder="e.g. 12 Market Street, near the post office"
                  className="store-input"
                  {...invalid("shipping_address_line1")}
                />
                <FieldError name="shipping_address_line1" errors={fieldErrors} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-city" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    value={form.shipping_city}
                    onChange={(e) => set("shipping_city", e.target.value)}
                    required
                    autoComplete="address-level2"
                    className="store-input"
                    {...invalid("shipping_city")}
                  />
                  <FieldError name="shipping_city" errors={fieldErrors} />
                </div>
                <div>
                  <label htmlFor="checkout-region" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    State / region
                  </label>
                  <input
                    id="checkout-region"
                    value={form.shipping_region}
                    onChange={(e) => set("shipping_region", e.target.value)}
                    autoComplete="address-level1"
                    placeholder="Optional"
                    className="store-input"
                  />
                  <FieldError name="shipping_region" errors={fieldErrors} />
                </div>
              </div>
                </>
              )}
              <div>
                <label htmlFor="checkout-notes" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Delivery notes (optional)
                </label>
                <textarea
                  id="checkout-notes"
                  value={form.shipping_notes}
                  onChange={(e) => set("shipping_notes", e.target.value)}
                  rows={2}
                  placeholder="Gate code, delivery instructions…"
                  className="store-input resize-none"
                />
              </div>
            </StorePanel>

            {ownAgent ? (
              <StorePanel title={SHIPPING.agentTitle}>
                <AgentFields form={form} errors={fieldErrors} onChange={(f, value) => { set(f.key, value); setFieldErrors((errors) => ({ ...errors, [f.error]: undefined })); }} />
              </StorePanel>
            ) : null}

            <StorePanel title="Pay with">
              {paymentError ? (
                <div className="text-sm space-y-2" style={{ color: "var(--text-muted)" }}>
                  <p>{CHECKOUT.paymentMethodsFailed}</p>
                  <button type="button" onClick={() => void loadPaymentMethods()} className="btn-primary !px-4 text-sm">
                    Try again
                  </button>
                </div>
              ) : paymentMethods?.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>{CHECKOUT.paymentMethodsUnavailable}</p>
              ) : (
                <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                  {(paymentMethods ?? []).map((method) => (
                    <Choice key={method.value} name="payment_method" choice={method} selected={form.payment_method === method.value} onSelect={() => set("payment_method", method.value)} icon={<PaymentIcon method={method.value} className="h-6 w-6 shrink-0" />} />
                  ))}
                </div>
              )}
            </StorePanel>
          </div>

          <div>
            <StorePanel title="Order summary" className="sticky top-28">
              {buying && cartItems.length > 0 ? <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{BUY_NOW.cartStays}</p> : null}
              <div className="space-y-3 max-h-72 overflow-y-auto text-sm">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3 items-center">
                    {item.product_image ? (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-14 w-14 shrink-0 border bg-white object-contain"
                        style={{ borderRadius: "var(--radius-sm)", borderColor: "var(--border)" }}
                      />
                    ) : (
                      <div
                        className="w-12 h-12 shrink-0 flex items-center justify-center border"
                        style={{ background: "var(--bg-muted)", borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
                      >
                        <HiOutlineCube className="w-6 h-6" style={{ color: "var(--text-muted)" }} aria-hidden />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-2" style={{ color: "var(--text-primary)" }}>
                        {item.product_name}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {item.quantity} {item.quantity === 1 ? "piece" : "pieces"}
                      </p>
                    </div>
                    <p className="text-sm font-semibold shrink-0" style={{ color: "var(--text-primary)" }}>
                      {item.price_tzs > 0 ? formatMoneyTzs(item.price_tzs * item.quantity) : CART.noPrice}
                    </p>
                  </div>
                ))}
              </div>

              {buyNow?.quote ? <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{REQUESTS.fixedLine}</p> : <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value.toUpperCase());
                    setCouponError("");
                    setCouponDiscountTzs(0);
                  }}
                  placeholder="Promo code"
                  className="store-input flex-1 !py-2"
                />
                <button
                  type="button"
                  onClick={() => void handleApplyCoupon()}
                  disabled={couponBusy || !couponCode.trim()}
                  className="btn-outline !px-4 text-sm shrink-0 disabled:opacity-50"
                >
                  {couponBusy ? "…" : "Apply"}
                </button>
              </div>}
              {couponError && <p className="text-xs text-red-600 dark:text-red-400">{couponError}</p>}

              <div className="space-y-2 pt-3 border-t text-sm" style={{ borderColor: "var(--border)" }}>
                <div className="flex justify-between">
                  <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                  <span style={{ color: "var(--text-primary)" }}>{formatMoneyTzs(subtotalTzs)}</span>
                </div>
                {discountTzs > 0 && couponCode.trim() && (
                  <div className="flex justify-between text-green-700 dark:text-green-400">
                    <span>Discount ({couponCode.trim()})</span>
                    <span>− {formatMoneyTzs(discountTzs)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span style={{ color: "var(--text-muted)" }}>{shippingLabel({ shipping_speed: !ownAgent && speeds.length ? speed : null })}</span>
                  <span>{ownAgent ? "By your agent" : "Not included"}</span>
                </div>
                <div
                  className="flex justify-between text-lg font-bold pt-2 border-t"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span>To pay now</span>
                  <span>{formatMoneyTzs(totalTzs)}</span>
                </div>
                {chargeText ? <p role="status" className="pt-1 font-medium">{chargeText}</p> : null}
              </div>

              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {brand.has_terms ? <>{TERMS.agree} <Link to="/terms" target="_blank" className="font-semibold underline">{TERMS.title.toLowerCase()}</Link>. </> : "By placing your order you agree to pay the amount shown. "}Import duties and taxes are not included.
              </p>

              {ownAgent ? null : (
                <label className="flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: "var(--text-secondary)" }}>
                  <input type="checkbox" checked={shippingUnderstood} onChange={(e) => setShippingUnderstood(e.target.checked)} required className="mt-0.5 w-4 h-4 shrink-0 accent-(--brand-primary)" />
                  <span>{shippingConsent(brand, speed)}</span>
                </label>
              )}

              {mustAcceptPolicy && (
                <label className="flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: "var(--text-secondary)" }}>
                  <input
                    type="checkbox"
                    checked={policyAccepted}
                    onChange={(e) => setPolicyAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 shrink-0 accent-(--brand-primary)"
                    required
                  />
                  <span>
                    {PRIVACY.checkoutCheckbox}{" "}
                    <Link
                      to="/privacy-policy"
                      target="_blank"
                      rel="noopener"
                      className="font-semibold underline underline-offset-2"
                      style={{ color: "var(--brand-ink)" }}
                    >
                      {PRIVACY.policyLinkLabel}
                    </Link>
                    .
                  </span>
                </label>
              )}

              {form.payment_method === "paypal" && payPalClientId ? (
                <PayPalButton
                  clientId={payPalClientId}
                  canStart={readyToOrder}
                  start={() => placeOrder(true)}
                  onDone={(id) => navigate(`/order-confirm/${id}`, { replace: true })}
                >
                  {placeOrderButton}
                </PayPalButton>
              ) : (
                placeOrderButton
              )}

              <Link to={buying ? buyNow.from : "/cart"} className="block text-center text-sm hover:underline" style={{ color: "var(--text-muted)" }}>
                {buyNow?.quote ? "Back to your request" : buying ? "Back to product" : "Back to cart"}
              </Link>
            </StorePanel>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
