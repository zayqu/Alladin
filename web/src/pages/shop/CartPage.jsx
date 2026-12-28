import { canOrderMinimum, minimumOrderQuantity, stockQuantity } from "@shared/productStock.js";
import { unitsInCart } from "@shared/productColors.js";
import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link, useNavigate } from "react-router-dom";
import { CheckIcon, TagIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube, HiOutlineShoppingCart } from "react-icons/hi2";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import api from "@/api/http.js";
import { saveCheckoutDraft } from "@/utils/checkoutDraft.js";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import QuantityStepper from "@/components/shop/QuantityStepper.jsx";
import { CART, CATALOG_LIST } from "@shared/storefrontLabels.js";

const CartPage = () => {
  usePageHead("Cart", { noindex: true });
  const navigate = useNavigate();
  const token = useUserStore((s) => s.token);
  const { items, cart, fetchCart, updateItem, removeItem, guestToken, getGuestToken } = useCartStore();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [couponCode, setCouponCode] = React.useState("");
  const [couponResult, setCouponResult] = React.useState(null);
  const [couponError, setCouponError] = React.useState("");
  const [applyingCoupon, setApplyingCoupon] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        await fetchCart(selectedCurrencyId, { silent: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedCurrencyId, fetchCart]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    setCouponError("");
    setCouponResult(null);
    try {
      const token = guestToken ?? getGuestToken();
      const subtotal = cart?.subtotal_tzs ?? items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
      const { data } = await api.post(
        "/api/v1/applyCoupon",
        { code: couponCode.trim(), subtotal_tzs: subtotal },
        { headers: { "X-Guest-Token": token } }
      );
      setCouponResult(data);
    } catch (e) {
      setCouponError(e?.response?.data?.error ?? CART.couponInvalid);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setCouponResult(null);
    setCouponCode("");
    setCouponError("");
  };

  const subtotalTzs = cart?.subtotal_tzs ?? items.reduce((s, i) => s + (i.price_tzs ?? 0) * i.quantity, 0);
  const discountTzs = couponResult?.discount_tzs ?? 0;
  const totalTzs = Math.max(0, subtotalTzs - discountTzs);

  const failed = useCartStore((s) => s.failed);
  const [retrying, setRetrying] = React.useState(false);
  const retry = async () => {
    setRetrying(true);
    await fetchCart(selectedCurrencyId, { silent: true });
    setRetrying(false);
  };
  const combined = useCartStore((s) => s.combined);
  const unpriced = items.some((item) => !(Number(item.price_tzs) > 0));
  const belowMinimum = items.some((item) => Number(item.quantity) < minimumOrderQuantity(item));

  if (loading) return <PageSpinner />;

  if (items.length === 0 && failed) {
    return (
      <div className="mx-auto max-w-md py-20 text-center" role="alert">
        <h1 className="store-page-title mb-2">{CART.failedTitle}</h1>
        <p className="mb-6" style={{ color: "var(--text-secondary)" }}>{CART.failedBody}</p>
        <button type="button" className="btn-primary" disabled={retrying} onClick={() => void retry()}>{retrying ? "Loading…" : CATALOG_LIST.retry}</button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20 max-w-md mx-auto">
        <HiOutlineShoppingCart className="w-16 h-16 mx-auto mb-4" style={{ color: "var(--text-muted)" }} aria-hidden />
        <h1 className="store-page-title mb-2">{CART.emptyTitle}</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          {CART.emptyBody}
        </p>
        <Link to="/products" className="btn-primary">
          {CART.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="store-page-title mb-6">
        Cart
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {failed ? (
            <StoreNotice className="mb-3">
              {CART.stale}{" "}
              <button type="button" className="py-1 font-semibold underline" disabled={retrying} onClick={() => void retry()}>{retrying ? "Loading…" : CATALOG_LIST.retry}</button>
            </StoreNotice>
          ) : null}
          {unpriced ? <StoreNotice className="mb-3">{CART.noPriceHelp}</StoreNotice> : null}
          {combined ? <StoreNotice className="mb-3">{CART.combined}</StoreNotice> : null}
          {!belowMinimum && !unpriced && items.some((item) => minimumOrderQuantity(item) > 1) && (
            <p className="mb-3 flex items-center gap-3 rounded-lg px-4 py-3 text-green-700 dark:text-green-400" style={{ background: "color-mix(in srgb, var(--color-green-600) 10%, var(--bg-elevated))" }}>
              <CheckIcon className="h-5 w-5 shrink-0" aria-hidden /> Minimum order met.
            </p>
          )}
          <StorePanel className="!p-0 overflow-hidden">
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex gap-4 p-4 md:p-5"
                  style={{ borderColor: "var(--border)" }}
                >
                  <Link to={`/products/${item.product_slug ?? item.product_id}`} className="shrink-0">
                    {item.primary_image || item.product_image ? (
                      <img
                        src={resolveMediaUrl(item.primary_image || item.product_image)}
                        alt={item.product_name}
                        className="h-20 w-20 bg-white object-contain"
                        style={{ borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
                      />
                    ) : (
                      <div
                        className="flex h-20 w-20 items-center justify-center"
                        style={{ background: "var(--bg-muted)", borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
                      >
                        <HiOutlineCube className="w-10 h-10" style={{ color: "var(--text-muted)" }} aria-hidden />
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <Link to={`/products/${item.product_slug ?? item.product_id}`}>
                      <h3 className="font-semibold leading-snug line-clamp-2 hover:underline" style={{ color: "var(--text-primary)" }}>
                        {item.product_name}
                      </h3>
                    </Link>
                    <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>{item.price_tzs > 0 ? `${formatMoneyTzs(item.price_tzs)} each` : CART.noPrice}</p>
                    <p className="mt-1 font-semibold sm:hidden">{item.price_tzs > 0 ? formatMoneyTzs(item.price_tzs * item.quantity) : "—"}</p>

                    {Number(item.quantity) < minimumOrderQuantity(item) && (
                      <div className="mt-2 text-sm">
                        <p className="text-red-600 dark:text-red-400">
                          {item.color
                            ? `Add ${minimumOrderQuantity(item) - item.quantity} more in any colour. The minimum order is ${unitsInCart(items, item.product_id) + minimumOrderQuantity(item) - item.quantity} in total.`
                            : `Minimum order: ${minimumOrderQuantity(item)} units`}
                        </p>
                        {canOrderMinimum(item) ? (
                          <div className="flex flex-wrap gap-x-4">
                            <button type="button" className="underline py-1" onClick={() => updateItem(item.id, minimumOrderQuantity(item))}>
                              {item.color ? `Add ${minimumOrderQuantity(item) - item.quantity} of this colour` : "Set to minimum"}
                            </button>
                            {item.color ? (
                              <Link to={`/products/${item.product_slug ?? item.product_id}`} className="underline py-1">
                                Choose another colour
                              </Link>
                            ) : null}
                          </div>
                        ) : <p>Remove this item to continue.</p>}
                      </div>
                    )}
                    <div className="-ml-24 mt-auto flex items-center justify-between gap-3 pt-4 sm:ml-0">
                      <QuantityStepper value={Number(item.quantity)} min={item.color ? 1 : minimumOrderQuantity(item)} max={stockQuantity(item) ?? undefined}
                        onChange={(next) => updateItem(item.id, next)} label={`Quantity of ${item.product_name}`} />
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="px-2 py-3 font-semibold hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="shrink-0 text-right hidden sm:block">
                    <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {item.price_tzs > 0 ? formatMoneyTzs(item.price_tzs * item.quantity) : "—"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </StorePanel>
        </div>

        <div>
          <StorePanel title="Order summary" className="sticky top-28">
            {couponResult ? (
              <div
                className="flex items-center justify-between px-3 py-2.5 text-sm border"
                style={{ borderColor: "var(--border)", borderRadius: "var(--radius-sm)", background: "var(--bg-muted)" }}
              >
                <div className="flex items-center gap-2">
                  <TagIcon className="w-4 h-4 text-green-600" />
                  <span className="font-semibold text-green-700 dark:text-green-400">{couponCode.toUpperCase()}</span>
                </div>
                <button type="button" onClick={removeCoupon} className="text-xs text-red-600 dark:text-red-400 hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder={CART.couponPlaceholder}
                  className="store-input flex-1 !py-2"
                />
                <button type="submit" disabled={applyingCoupon} className="btn-soft !min-h-11 !px-4 shrink-0 disabled:opacity-50">
                  {applyingCoupon ? "…" : "Apply"}
                </button>
              </form>
            )}
            {couponError && <p className="text-xs text-red-600 dark:text-red-400">{couponError}</p>}

            <div className="space-y-2 pt-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                  {unpriced ? "—" : formatMoneyTzs(subtotalTzs)}
                </span>
              </div>
              {discountTzs > 0 && (
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>Discount</span>
                  <span>− {formatMoneyTzs(discountTzs)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span style={{ color: "var(--text-muted)" }}>Shipping</span>
                <span style={{ color: "var(--text-muted)" }}>Not included</span>
              </div>
              <div
                className="flex justify-between text-lg font-bold pt-3 mt-2 border-t"
                style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
              >
                <span>{CART.estimatedTotal}</span>
                <span>{unpriced ? "—" : formatMoneyTzs(totalTzs)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                saveCheckoutDraft({ couponCode: couponResult ? couponCode : null });
                if (!token) {
                  navigate("/auth/login", { state: { from: "/checkout" } });
                  return;
                }
                navigate("/checkout");
              }}
              disabled={belowMinimum || unpriced}
              className="btn-primary w-full py-3 mt-2 disabled:opacity-50"
            >
              {CART.proceedToCheckout}
            </button>

            {!token ? (
              <p className="text-xs text-center leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {CART.checkoutSignInRequired}{" "}
                <Link
                  to="/auth/login"
                  state={{ from: "/checkout" }}
                  className="font-semibold hover:underline"
                  style={{ color: "var(--brand-ink)" }}
                >
                  {CART.guestCheckoutSignIn}
                </Link>
              </p>
            ) : null}

            <Link to="/products" className="block text-center text-sm hover:underline" style={{ color: "var(--text-muted)" }}>
              {CART.continueShopping}
            </Link>
          </StorePanel>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
