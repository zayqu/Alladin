import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { HiOutlineCreditCard, HiOutlineCube } from "react-icons/hi2";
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
} from "@/utils/checkoutDraft.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { CHECKOUT, PRIVACY } from "@shared/storefrontLabels.js";
import { parseShippingQuote } from "@shared/shippingQuote.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "@/stores/privacyPolicyStore.js";

const CheckoutPaymentIcon = HiOutlineCreditCard;

const CheckoutPage = () => {
  const navigate = useNavigate();
  const user = useUserStore((s) => s.user);
  const { items, cart, guestToken, getGuestToken, fetchCart } = useCartStore();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);

  const [form, setForm] = React.useState({
    customer_name: user?.name ?? "",
    customer_phone: user?.phone ?? "",
    customer_email: user?.email ?? "",
    shipping_address_line1: "",
    shipping_city: "",
    shipping_region: "",
    shipping_country: "Tanzania",
    shipping_notes: "",
    payment_method: "",
  });
  const [quotedShippingTzs, setQuotedShippingTzs] = React.useState("");
  const [milestones, setMilestones] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [paymentMethods, setPaymentMethods] = React.useState([]);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = React.useState(true);
  const selectedPayment = paymentMethods.find((m) => m.value === form.payment_method) ?? paymentMethods[0];

  const [cartLoading, setCartLoading] = React.useState(true);
  const [couponCode, setCouponCode] = React.useState(() => readCheckoutDraft()?.couponCode ?? "");
  const [couponDiscountTzs, setCouponDiscountTzs] = React.useState(0);
  const [couponError, setCouponError] = React.useState("");
  const [couponBusy, setCouponBusy] = React.useState(false);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);

  React.useEffect(() => {
    let cancelled = false;
    api.get("/api/v1/getPaymentMethodsPublic")
      .then(({ data }) => {
        if (!cancelled) setPaymentMethods(Array.isArray(data.methods) ? data.methods : []);
      })
      .catch(() => { if (!cancelled) setPaymentMethods([]); })
      .finally(() => { if (!cancelled) setPaymentMethodsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  // Acceptance is required when a policy is published and either the user is a
  // guest, or a signed-in user hasn't accepted the current version yet.
  const policyPublished = Number(policy?.version ?? 0) > 0;
  const mustAcceptPolicy = policyPublished && userNeedsPolicyAcceptance(policy, user);

  React.useEffect(() => {
    fetchCart(selectedCurrencyId, { silent: true }).finally(() => setCartLoading(false));
  }, [fetchCart, selectedCurrencyId]);

  React.useEffect(() => {
    api
      .get("/api/v1/getShippingLocationsPublic")
      .then((r) => setMilestones(r.data.shipping_locations ?? []))
      .catch(() => setMilestones([]));
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setForm((f) => ({
        ...f,
        customer_name: user?.name ?? f.customer_name,
        customer_phone: user?.phone ?? f.customer_phone,
        customer_email: user?.email ?? f.customer_email,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [user?.name, user?.phone, user?.email]);

  React.useEffect(() => {
    if (cartLoading || items.length > 0) return;
    navigate("/cart", { replace: true });
  }, [cartLoading, items.length, navigate]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const subtotalTzs = cart?.subtotal_tzs ?? items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
  const shippingFee = parseShippingQuote(quotedShippingTzs);
  const discountTzs = couponDiscountTzs;
  const totalTzs = Math.max(0, subtotalTzs + (shippingFee ?? 0) - discountTzs);

  const applyCouponRequest = React.useCallback(
    async (code) => {
      const trimmed = code.trim();
      if (!trimmed) return;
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
        toast.success("Coupon applied");
      } catch (err) {
        setCouponDiscountTzs(0);
        setCouponError(err?.response?.data?.error ?? "Invalid coupon");
      } finally {
        setCouponBusy(false);
      }
    },
    [subtotalTzs, guestToken, getGuestToken]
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (shippingFee === null) {
      toast.error("Enter a valid shipping fee in TZS.");
      return;
    }
    if (couponCode.trim() && couponError) {
      toast.error("Fix or remove the coupon before continuing");
      return;
    }
    if (mustAcceptPolicy && !policyAccepted) {
      toast.error(PRIVACY.checkoutRequired);
      return;
    }
    if (!selectedPayment) {
      toast.error("No payment method is currently available.");
      return;
    }
    setLoading(true);
    const hdrToken = guestToken ?? getGuestToken();
    try {
      const { data } = await api.post(
        "/api/v1/checkout",
        {
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email?.trim() || undefined,
          guest_email: undefined,
          guest_phone: undefined,
          shipping_address_line1: form.shipping_address_line1,
          shipping_city: form.shipping_city,
          shipping_region: form.shipping_region || undefined,
          shipping_country: form.shipping_country || "Tanzania",
          shipping_notes: form.shipping_notes || undefined,
          notes: form.shipping_notes || undefined,
          payment_method: selectedPayment.value,
          shipping_fee_tzs: shippingFee,
          currency_id: selectedCurrencyId,
          coupon_code: couponCode.trim() ? couponCode.trim().toUpperCase() : undefined,
          privacy_policy_accepted: mustAcceptPolicy ? policyAccepted : undefined,
        },
        { headers: { "X-Guest-Token": hdrToken } }
      );
      saveOrderReceipt(data.order);
      clearCheckoutDraft();
      const next = data.payment?.checkout_url || data.pesapal?.checkout_url || data.pesapal?.payment_url;
      const orderId = data.order?.id ?? data.order_id;
      if (next) {
        window.location.assign(next);
        return;
      }
      toast.error("Order saved, but the payment page did not open. Check your order to continue.");
      navigate(`/order-confirm/${orderId}`, { replace: true });
    } catch (err) {
      if (err?.response?.data?.order?.id) {
        saveOrderReceipt(err.response.data.order);
        clearCheckoutDraft();
        navigate(`/order-confirm/${err.response.data.order.id}`, { replace: true });
        return;
      }
      const msg = err?.response?.data?.error ?? err?.response?.data?.message ?? "Checkout failed";
      toast.error(typeof msg === "string" ? msg : "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  if (cartLoading) return <PageSpinner />;
  if (items.length === 0) return null;

  return (
    <div className="pb-16 max-w-6xl mx-auto">
      <nav className="store-breadcrumb mb-6" aria-label="Breadcrumb">
        <Link to="/cart">Cart</Link>
        <ChevronRightIcon className="w-4 h-4 shrink-0" aria-hidden />
        <span style={{ color: "var(--text-primary)" }}>Checkout</span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="store-page-title">Checkout</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Review your details and place your order.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <StorePanel title="Contact details">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    Full name *
                  </label>
                  <input
                    value={form.customer_name}
                    onChange={(e) => set("customer_name", e.target.value)}
                    required
                    autoComplete="name"
                    className="store-input"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    Phone *
                  </label>
                  <input
                    value={form.customer_phone}
                    onChange={(e) => set("customer_phone", e.target.value)}
                    required
                    type="tel"
                    autoComplete="tel"
                    className="store-input"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Email (optional)
                </label>
                <input
                  value={form.customer_email}
                  onChange={(e) => set("customer_email", e.target.value)}
                  type="email"
                  autoComplete="email"
                  className="store-input"
                />
              </div>
            </StorePanel>

            <StorePanel title="Delivery address">
              <div>
                <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Street, area, or landmark *
                </label>
                <input
                  value={form.shipping_address_line1}
                  onChange={(e) => set("shipping_address_line1", e.target.value)}
                  required
                  autoComplete="address-line1"
                  placeholder="Street, building, landmark…"
                  className="store-input"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    City *
                  </label>
                  <input
                    value={form.shipping_city}
                    onChange={(e) => set("shipping_city", e.target.value)}
                    required
                    autoComplete="address-level2"
                    placeholder="e.g. Dar es Salaam"
                    className="store-input"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                    Region / district
                  </label>
                  <input
                    value={form.shipping_region}
                    onChange={(e) => set("shipping_region", e.target.value)}
                    autoComplete="address-level1"
                    placeholder="Optional"
                    className="store-input"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Country
                </label>
                <input
                  value={form.shipping_country}
                  onChange={(e) => set("shipping_country", e.target.value)}
                  autoComplete="country-name"
                  className="store-input"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Delivery notes (optional)
                </label>
                <textarea
                  value={form.shipping_notes}
                  onChange={(e) => set("shipping_notes", e.target.value)}
                  rows={2}
                  placeholder="Gate code, delivery instructions…"
                  className="store-input resize-none"
                />
              </div>
              <div
                className="border px-4 py-3 text-sm space-y-2"
                style={{ background: "var(--bg-muted)", borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
              >
                <p style={{ color: "var(--text-secondary)" }}>
                  <strong style={{ color: "var(--brand-primary)" }}>Shipping</strong>
                  {" — "}
                  {CHECKOUT.shippingInfoLead}
                </p>
                <details className="group">
                  <summary
                    className="cursor-pointer text-xs font-semibold list-none flex items-center gap-1"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    <span className="group-open:rotate-90 transition-transform inline-block">▸</span>
                    {CHECKOUT.shippingQuoteToggle}
                  </summary>
                  <div className="mt-3">
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-muted)" }}>
                      {CHECKOUT.shippingQuoteFieldLabel}
                    </label>
                    <input
                      value={quotedShippingTzs}
                      onChange={(e) => setQuotedShippingTzs(e.target.value)}
                      inputMode="decimal"
                      type="text"
                      placeholder="0"
                      className="store-input sm:max-w-xs"
                    />
                  </div>
                </details>
              </div>
            </StorePanel>

            {milestones.length > 0 ? (
              <StorePanel title={CHECKOUT.shipmentMilestonesTitle}>
                <ul className="space-y-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                  {milestones.map((m) => (
                    <li key={m.id}>· {m.name}</li>
                  ))}
                </ul>
              </StorePanel>
            ) : null}

            <StorePanel title="Payment">
              {paymentMethodsLoading ? (
                <p className="text-sm" role="status">Loading payment methods…</p>
              ) : paymentMethods.length === 0 ? (
                <p className="text-sm" role="status">No payment method is currently available. Try again later.</p>
              ) : paymentMethods.map((method) => (
                <label key={method.value} className="flex items-start gap-3 p-4 border rounded mb-2 cursor-pointer">
                  <input type="radio" name="payment_method" value={method.value}
                    checked={method.value === selectedPayment?.value}
                    onChange={() => setForm((f) => ({ ...f, payment_method: method.value }))} />
                  <CheckoutPaymentIcon className="w-6 h-6 shrink-0" aria-hidden />
                  <span>
                    <span className="block font-semibold text-sm">{method.label}</span>
                    <span className="block text-xs mt-1" style={{ color: "var(--text-muted)" }}>{method.hint}</span>
                  </span>
                </label>
              ))}
            </StorePanel>
          </div>

          <div>
            <StorePanel title="Order summary" className="sticky top-28">
              <div className="flex gap-2 -mt-2">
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
                  className="btn-primary !px-4 text-sm shrink-0 disabled:opacity-50"
                >
                  {couponBusy ? "…" : "Apply"}
                </button>
              </div>
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}

              <div className="space-y-3 max-h-52 overflow-y-auto text-sm">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3 items-center">
                    {item.product_image ? (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="w-12 h-12 object-cover shrink-0 border"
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
                      <p className="text-xs font-medium line-clamp-2" style={{ color: "var(--text-primary)" }}>
                        {item.product_name}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-xs font-semibold shrink-0" style={{ color: "var(--text-primary)" }}>
                      {formatMoneyTzs((item.price_tzs ?? 0) * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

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
                  <span style={{ color: "var(--text-muted)" }}>Shipping (if quoted)</span>
                  <span>{shippingFee > 0 ? formatMoneyTzs(shippingFee) : "—"}</span>
                </div>
                <div
                  className="flex justify-between text-lg font-bold pt-2 border-t"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span>Total</span>
                  <span style={{ color: "var(--brand-primary)" }}>{formatMoneyTzs(totalTzs)}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                By placing your order you agree to pay the amount shown. Taxes or duties may apply separately where required.
              </p>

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
                      style={{ color: "var(--brand-primary)" }}
                    >
                      {PRIVACY.policyLinkLabel}
                    </Link>
                    .
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={loading || !selectedPayment || (couponCode.trim() !== "" && couponError !== "") || (mustAcceptPolicy && !policyAccepted)}
                className="btn-primary w-full py-3.5 disabled:opacity-50"
              >
                {loading ? "Placing order…" : "Place order"}
              </button>

              <Link to="/cart" className="block text-center text-sm hover:underline" style={{ color: "var(--text-muted)" }}>
                Back to cart
              </Link>
            </StorePanel>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
