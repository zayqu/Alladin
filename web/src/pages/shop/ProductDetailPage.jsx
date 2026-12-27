import React from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useReturnHere } from "@/utils/signInReturn.js";
import { HeartIcon, StarIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { useCartStore } from "@/stores/cartStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { ProductPrice } from "@/components/shop/ProductPrice.jsx";
import QuantityStepper from "@/components/shop/QuantityStepper.jsx";
import { formatLinePrice, formatProductPrice } from "@/utils/formatProductPrice.js";
import { asList } from "@/utils/apiList.js";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore.js";
import { useToast } from "@/hooks/toast.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import ProductCard from "@/components/shop/ProductCard.jsx";
import ProductImageGallery from "@/components/shop/ProductImageGallery.jsx";
import { canOrderMinimum, minimumOrderQuantity, stockQuantity } from "@shared/productStock.js";
import { imagesForColor, productColors, unitsInCart } from "@shared/productColors.js";
import { saveBuyNow } from "@/utils/buyNow.js";
import { BUY_NOW, CATALOG_LIST } from "@shared/storefrontLabels.js";
import ColorQuantities from "@/components/shop/ColorQuantities.jsx";
import { serverDate } from "@shared/serverTime.js";

const StarRating = ({ rating, size = "w-4 h-4" }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) =>
      n <= rating ? (
        <StarSolid key={n} className={`${size}`} style={{ color: "var(--brand-ink)" }} />
      ) : (
        <StarIcon key={n} className={`${size}`} style={{ color: "var(--border-strong)" }} />
      )
    )}
  </div>
);

function Fact({ label, value }) {
  return value ? (
    <div className="store-group__row"><dt>{label}</dt><dd className="text-right" style={{ color: "var(--text-secondary)" }}>{value}</dd></div>
  ) : null;
}

const ProductDetailPage = () => {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const here = useReturnHere();
  const { showToast } = useToast();
  const addItem = useCartStore((s) => s.addItem);
  const isAuthenticated = useUserStore((s) => !!s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const trackView = useRecentlyViewedStore((s) => s.trackView);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);

  const [product, setProduct] = React.useState(null);
  const [relatedProducts, setRelatedProducts] = React.useState([]);
  const [reviews, setReviews] = React.useState([]);
  const [images, setImages] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [requestedQty, setQty] = React.useState(null);
  const inCart = useCartStore((s) => unitsInCart(s.items, product?.id));
  const [adding, setAdding] = React.useState(false);
  const [picked, setPicked] = React.useState({ product: null, color: null, quantities: {} });
  const [colorMissing, setColorMissing] = React.useState(false);
  const colorRef = React.useRef(null);
  const colors = React.useMemo(() => productColors(images), [images]);
  // Several colours: any number of each in one go. The numbers belong to the product they were set on.
  const mixing = colors.length > 1;
  const own = picked.product === product?.id ? picked : { color: null, quantities: {} };
  const color = mixing ? own.color : (colors[0]?.name ?? null);
  const minimum = minimumOrderQuantity(product);
  const lines = mixing
    ? colors.map(({ name }) => ({ color: name, quantity: own.quantities[name] ?? 0 })).filter((line) => line.quantity > 0)
    : [{ color, quantity: Math.max(minimum, requestedQty ?? 1) }];
  const qty = lines.reduce((sum, line) => sum + line.quantity, 0);
  const needed = Math.max(0, minimum - inCart - qty);
  const shownImages = React.useMemo(() => imagesForColor(images, color), [images, color]);

  const wishlisted = React.useMemo(
    () => product && wishlistItems.some((i) => (i.product_id ?? i.id) === product.id),
    [product, wishlistItems]
  );

  const [showReviewForm, setShowReviewForm] = React.useState(false);
  const [reviewForm, setReviewForm] = React.useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        const [pRes, rRes] = await Promise.all([
          api.get(`/api/v1/getProductPublic/${idOrSlug}`, { params: { currency_id: selectedCurrencyId } }),
          api.get(`/api/v1/getProductReviews/${idOrSlug}`),
        ]);
        if (cancelled) return;
        const p = pRes.data.product ?? pRes.data;
        setProduct(p);
        trackView(p);
        const imgs = pRes.data.images ?? [];
        setImages(imgs);
        setReviews(rRes.data.reviews ?? []);
        if (p.category_id) {
          api
            .get("/api/v1/getProductsPublic", {
              params: { category_id: p.category_id, per_page: 5, currency_id: selectedCurrencyId },
            })
            .then((relRes) => {
              if (cancelled) return;
              setRelatedProducts(asList(relRes.data.products).filter((row) => row.id !== p.id).slice(0, 4));
            })
            .catch(() => {
              if (!cancelled) setRelatedProducts([]);
            });
        } else {
          setRelatedProducts([]);
        }
      } catch (error) {
        if (cancelled) return;
        const gone = error.response?.status === 404;
        setLoadError(!gone);
        if (gone) useRecentlyViewedStore.getState().forget(idOrSlug);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idOrSlug, selectedCurrencyId, trackView, attempt]);

  const showColor = (name) => setPicked({ ...own, product: product.id, color: name });
  const setColorQuantity = (name, quantity) => {
    setPicked({ product: product.id, color: name, quantities: { ...own.quantities, [name]: quantity } });
    setColorMissing(false);
  };

  const showColorChoice = () => colorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  /** Never guess a colour: ask, and bring the choices into view. */
  const needsColor = () => {
    if (qty > 0) return false;
    setColorMissing(true);
    showColorChoice();
    return true;
  };

  const handleAddToCart = async () => {
    if (!product || !canOrderMinimum(product) || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    setAdding(true);
    const left = { ...own.quantities };
    for (const line of lines) {
      if (!(await addItem(product.id, line.quantity, selectedCurrencyId, line.color))) break;
      delete left[line.color];
    }
    if (mixing) setPicked({ ...own, product: product.id, quantities: left });
    setAdding(false);
  };

  /** Only what is chosen here goes to checkout. The cart is not used and not changed. */
  const handleBuyNow = () => {
    if (!product || !canOrderMinimum(product) || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    if (qty < minimum) {
      showToast(BUY_NOW.tooFew(minimum, qty), "error");
      showColorChoice();
      return;
    }
    const items = lines.map((line) => ({ product_id: product.id, color: line.color ?? undefined, quantity: line.quantity }));
    if (saveBuyNow({ items, from: `/products/${product.slug ?? product.id}` })) navigate("/checkout?buy=now");
    else showToast(BUY_NOW.failed, "error");
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate("/auth/login", { state: here });
      return;
    }
    try {
      if (wishlisted) {
        await api.delete(`/api/v1/customer/removeFromWishlist/${product.id}`);
        notifyWishlistToggle(product.id, false);
        showToast("Removed from wishlist");
      } else {
        await api.post("/api/v1/customer/addToWishlist", { product_id: product.id });
        notifyWishlistToggle(product.id, true);
        showToast("Saved to wishlist");
      }
    } catch {
      showToast("Could not update wishlist", "error");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/auth/login", { state: here });
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post("/api/v1/customer/addReview", {
        product_id: product.id,
        ...reviewForm,
      });
      setShowReviewForm(false);
      setReviewForm({ rating: 5, title: "", body: "" });
      const r = await api.get(`/api/v1/getProductReviews/${idOrSlug}`);
      setReviews(r.data.reviews ?? []);
      showToast("Review submitted — it will appear after approval");
    } catch {
      showToast("Could not submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <PageSpinner />;

  if (!product) {
    return (
      <div className="text-center py-24">
        <p className="text-lg" style={{ color: "var(--text-muted)" }}>
          {loadError ? CATALOG_LIST.loadErrorBody : "Product not found"}
        </p>
        {loadError ? (
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-4 btn-primary text-sm">
            {CATALOG_LIST.retry}
          </button>
        ) : (
          <Link to="/products" className="mt-4 inline-block btn-primary text-sm">
            Back to shop
          </Link>
        )}
      </div>
    );
  }

  const avgRating = reviews.length
    ? Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length)
    : 0;
  const inStock = canOrderMinimum(product);

  const stock = stockQuantity(product);
  const unitPrice = formatProductPrice(product.price, product.currency_code ?? "TZS");
  const orderPrice = formatLinePrice(product.price, qty, product.currency_code ?? "TZS");
  const buttons = (
    <>
      <button type="button" onClick={handleAddToCart} disabled={adding || !inStock} className="btn-primary w-full disabled:opacity-50" style={{ minHeight: "3.125rem", fontSize: "1.0625rem" }}>
        {!inStock ? "Out of stock" : adding ? "Adding…" : "Add to cart"}
      </button>
      {inStock && <button type="button" onClick={handleBuyNow} disabled={adding} className="btn-soft w-full disabled:opacity-50">Buy now</button>}
    </>
  );

  return (
    <div className="space-y-10 pb-28 lg:pb-0">
      <nav className="store-breadcrumb !mb-6" aria-label="Breadcrumb">
        <Link to="/">Shop</Link>
        {product.category_name && (
          <>
            <span>/</span>
            <Link to={`/categories/${product.category_slug ?? product.category_id}`}>{product.category_name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)] lg:gap-16">
        <ProductImageGallery images={shownImages} alt={color ? `${product.name}, ${color}` : product.name} />

        <div className="space-y-6">
          <div>
            {product.brand_name && <p className="mb-1 text-sm" style={{ color: "var(--text-secondary)" }}>{product.brand_name}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="store-page-title">{product.name}</h1>
              <button type="button" onClick={handleWishlist} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className="-mt-1 shrink-0 p-2.5">
                {wishlisted ? <HeartSolid className="h-6 w-6 text-red-500" /> : <HeartIcon className="h-6 w-6" />}
              </button>
            </div>
            {product.description && <p className="mt-2 whitespace-pre-line text-[1.0625rem] leading-snug" style={{ color: "var(--text-secondary)" }}>{product.description}</p>}
            {reviews.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <StarRating rating={avgRating} />
                <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{reviews.length} review{reviews.length !== 1 ? "s" : ""}</span>
              </div>
            )}
          </div>

          <div>
            <div className="px-4 py-3" style={{ background: "var(--brand-primary-soft)", borderRadius: "var(--radius-md)" }}>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{minimum > 1 ? `${minimum} or more` : "Price"}</p>
              <p className="text-[1.0625rem] font-semibold"><ProductPrice product={product} /></p>
            </div>
            <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              {minimum > 1 ? `Minimum order ${minimum} pieces${mixing ? " in total. Mix the colours as you like" : ""}. ` : ""}Shipping is not included. You choose who ships at checkout.
            </p>
          </div>

          {colors.length === 1 && <p><span style={{ color: "var(--text-secondary)" }}>Colour: </span>{color}</p>}

          {inStock && mixing && (
            <div ref={colorRef}>
              <ColorQuantities colors={colors} quantities={own.quantities} max={stock ?? undefined} shown={color} onShow={showColor} onChange={setColorQuantity} missing={colorMissing} />
              <div className="mt-4 flex items-baseline justify-between gap-4" aria-live="polite">
                <span style={{ color: "var(--text-secondary)" }}>
                  {qty} {qty === 1 ? "piece" : "pieces"}{inCart > 0 ? `, ${inCart} in your cart` : ""}
                  {needed > 0 && <strong className="block text-sm" style={{ color: "var(--text-primary)" }}>Add {needed} more to reach the minimum, any colour</strong>}
                </span>
                <span className="text-[1.375rem] font-bold leading-tight">{orderPrice}</span>
              </div>
            </div>
          )}

          {inStock && !mixing && (
            <div>
              <p className="mb-2" style={{ color: "var(--text-secondary)" }}>Quantity</p>
              <div className="flex flex-wrap items-center gap-4">
                <QuantityStepper value={qty} min={minimum} max={stock ?? undefined} onChange={setQty} />
                <div>
                  <p className="text-[1.375rem] font-bold leading-tight" aria-live="polite">{orderPrice}</p>
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{unitPrice} each</p>
                </div>
              </div>
            </div>
          )}

          <div className="hidden space-y-3 lg:block">{buttons}</div>
        </div>
      </div>

      {/* Phones: always within reach, above the tab bar */}
      <div className="pdp-sticky-actions lg:hidden">
        <div className="grid grid-cols-2 gap-2">{buttons}</div>
      </div>

      <section className="lg:max-w-[42rem]">
        <h2 className="store-section-title mb-3">Specifications</h2>
        <dl className="store-group">
          <Fact label="Colours" value={colors.map((c) => c.name).join(", ")} />
          <Fact label="Minimum order" value={`${minimum} ${minimum === 1 ? "piece" : "pieces"}`} />
          <Fact label="Brand" value={product.brand_name} />
          <Fact label="Availability" value={inStock ? "In stock" : "Out of stock"} />
        </dl>
      </section>

      <StorePanel
        title={`Customer reviews (${reviews.length})`}
        className="!space-y-6"
      >
        <div className="flex justify-end -mt-2">
          {isAuthenticated ? (
            <button type="button" onClick={() => setShowReviewForm((v) => !v)} className="btn-outline text-sm py-2 px-4">
              {showReviewForm ? "Cancel" : "Write a review"}
            </button>
          ) : (
            <Link to="/auth/login" state={here} className="btn-outline text-sm py-2 px-4">
              Sign in to write a review
            </Link>
          )}
        </div>

        {showReviewForm && (
          <form onSubmit={handleReviewSubmit} className="space-y-4 p-4 border" style={{ borderColor: "var(--border)", borderRadius: "var(--radius-sm)", background: "var(--bg-muted)" }}>
            <div>
              <label className="text-sm font-medium mb-2 block" style={{ color: "var(--text-secondary)" }}>
                Rating
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}>
                    {n <= reviewForm.rating ? (
                      <StarSolid className="w-6 h-6" style={{ color: "var(--brand-ink)" }} />
                    ) : (
                      <StarIcon className="w-6 h-6" style={{ color: "var(--border-strong)" }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Title
              </label>
              <input
                value={reviewForm.title}
                onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                className="store-input"
                placeholder="Summary"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Review
              </label>
              <textarea
                value={reviewForm.body}
                onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                rows={3}
                className="store-input resize-none"
                placeholder="Share your experience…"
              />
            </div>
            <button type="submit" disabled={submittingReview} className="btn-primary text-sm disabled:opacity-50">
              {submittingReview ? "Submitting…" : "Submit review"}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-center py-8 text-sm" style={{ color: "var(--text-muted)" }}>
            No reviews yet.{" "}
            {isAuthenticated ? "Be the first to review this product." : "Sign in to leave the first review."}
          </p>
        ) : (
          <div className="space-y-4 divide-y" style={{ borderColor: "var(--border)" }}>
            {reviews.map((r) => (
              <article key={r.id} className="pt-4 first:pt-0">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                      {r.customer_name ?? r.user_name ?? "Customer"}
                    </p>
                    <StarRating rating={r.rating} size="w-3.5 h-3.5" />
                  </div>
                  <time className="text-xs shrink-0" style={{ color: "var(--text-muted)" }}>
                    {serverDate(r.created_at).toLocaleDateString()}
                  </time>
                </div>
                {r.title && (
                  <p className="font-semibold text-sm mb-1" style={{ color: "var(--text-primary)" }}>
                    {r.title}
                  </p>
                )}
                {r.body && (
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {r.body}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </StorePanel>

      {relatedProducts.length > 0 && (
        <section>
          <h2 className="store-section-title mb-4">
            You may also like
          </h2>
          <div className="product-listing-grid">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetailPage;
