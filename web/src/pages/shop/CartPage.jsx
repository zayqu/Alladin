import { canOrderMinimum, minimumOrderQuantity } from "@shared/productStock.js";
import { unitsInCart } from "@shared/productColors.js";
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { TrashIcon, TagIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube, HiOutlineShoppingCart } from "react-icons/hi2";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import api from "@/api/http.js";
import { saveCheckoutDraft } from "@/utils/checkoutDraft.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { CART } from "@shared/storefrontLabels.js";

const CartPage = () => {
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

  const belowMinimum = items.some((item) => Number(item.quantity) < minimumOrderQuantity(item));

  if (loading) return <PageSpinner />;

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
        Shopping cart
        <span className="text-base font-normal ml-2" style={{ color: "var(--text-muted)" }}>
          ({items.length} item{items.length !== 1 ? "s" : ""})
        </span>
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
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
                        className="w-24 h-24 object-cover border"
                        style={{ borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
                      />
                    ) : (
                      <div
                        className="w-24 h-24 flex items-center justify-center border"
                        style={{ background: "var(--bg-muted)", borderColor: "var(--border)", borderRadius: "var(--radius-sm)" }}
                      >
                        <HiOutlineCube className="w-10 h-10" style={{ color: "var(--text-muted)" }} aria-hidden />
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <Link to={`/products/${item.product_slug ?? item.product_id}`}>
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2 hover:underline" style={{ color: "var(--text-primary)" }}>
                        {item.product_name}
                      </h3>
                    </Link>
                    <p className="text-sm font-bold mt-1" style={{ color: "var(--brand-primary)" }}>
                      {formatMoneyTzs(item.price_tzs)}
                      <span className="font-normal text-xs ml-1" style={{ color: "var(--text-muted)" }}>
                        each
                      </span>
                    </p>

                    {Number(item.quantity) < minimumOrderQuantity(item) && (
                      <div className="mt-2 text-sm">
                        <p className="text-red-600">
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
                    <div className="flex items-center justify-between mt-auto pt-3 gap-3">
                      <div
                        className="inline-flex items-center border text-sm"
                        style={{ borderColor: "var(--border-strong)", borderRadius: "var(--radius-sm)" }}
                      >
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, Number(item.quantity) - 1)}
                          disabled={Number(item.quantity) <= (item.color ? 1 : minimumOrderQuantity(item))}
                          aria-label="Fewer"
                          className="w-9 h-9 font-medium hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30"
                        >
                          −
                        </button>
                        <span className="w-9 text-center font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, Number(item.quantity) + 1)}
                          aria-label="More"
                          className="w-9 h-9 font-medium hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-sm flex items-center gap-1 text-red-600 hover:underline"
                      >
                        <TrashIcon className="w-4 h-4" />
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="shrink-0 text-right hidden sm:block">
                    <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>
                      Line total
                    </p>
                    <p className="font-bold" style={{ color: "var(--text-primary)" }}>
                      {formatMoneyTzs((item.price_tzs ?? 0) * item.quantity)}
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
                <button type="button" onClick={removeCoupon} className="text-xs text-red-600 hover:underline">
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
                <button type="submit" disabled={applyingCoupon} className="btn-primary !px-4 text-sm shrink-0 disabled:opacity-50">
                  {applyingCoupon ? "…" : "Apply"}
                </button>
              </form>
            )}
            {couponError && <p className="text-xs text-red-600">{couponError}</p>}

            <div className="space-y-2 pt-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                  {formatMoneyTzs(subtotalTzs)}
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
                <span style={{ color: "var(--text-muted)" }}>At checkout</span>
              </div>
              <div
                className="flex justify-between text-lg font-bold pt-3 mt-2 border-t"
                style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
              >
                <span>{CART.estimatedTotal}</span>
                <span style={{ color: "var(--brand-primary)" }}>{formatMoneyTzs(totalTzs)}</span>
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
              disabled={belowMinimum}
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
                  style={{ color: "var(--brand-primary)" }}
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
