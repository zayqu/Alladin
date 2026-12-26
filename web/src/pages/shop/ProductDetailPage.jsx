import React from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ShoppingCartIcon, HeartIcon, StarIcon, CheckIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { useCartStore } from "@/stores/cartStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { ProductPrice } from "@/components/shop/ProductPrice.jsx";
import { asList } from "@/utils/apiList.js";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore.js";
import { useToast } from "@/hooks/toast.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import ProductCard from "@/components/shop/ProductCard.jsx";
import ProductImageGallery from "@/components/shop/ProductImageGallery.jsx";
import { canOrderMinimum, minimumOrderQuantity, stockQuantity } from "@shared/productStock.js";
import { imagesForColor, productColors, unitsInCart } from "@shared/productColors.js";
import { CATALOG_LIST } from "@shared/storefrontLabels.js";
import ColorPicker from "@/components/shop/ColorPicker.jsx";

const StarRating = ({ rating, size = "w-4 h-4" }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) =>
      n <= rating ? (
        <StarSolid key={n} className={`${size}`} style={{ color: "var(--brand-primary)" }} />
      ) : (
        <StarIcon key={n} className={`${size}`} style={{ color: "var(--border-strong)" }} />
      )
    )}
  </div>
);

function QuantityPicker({ product, qty, setQty, inStock, mixing, inCart }) {
  const availableQty = stockQuantity(product);
  const minimum = minimumOrderQuantity(product);
  const fewest = mixing ? 1 : minimum;
  return (
    <div className="space-y-3">
      {minimum > 1 && (
        <p className="text-sm">
          Minimum order: {minimum} units{mixing ? " in total. Mix the colours as you like." : ""}
          {mixing && inCart > 0 && inCart < minimum ? (
            <strong className="block">You have {inCart} in your cart. Add {minimum - inCart} more in any colour.</strong>
          ) : null}
        </p>
      )}

      {inStock && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
            Quantity
          </span>
          <div
            className="inline-flex items-center border"
            style={{ borderColor: "var(--border-strong)", borderRadius: "var(--radius-sm)" }}
          >
            <button
              type="button"
              onClick={() => setQty(Math.max(fewest, qty - 1))}
              disabled={qty <= fewest}
              aria-label="Fewer"
              className="w-10 h-10 text-lg font-medium hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30"
              style={{ color: "var(--text-primary)" }}
            >
              −
            </button>
            <span className="w-10 text-center font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty(Math.min(availableQty ?? qty + 1, qty + 1))}
              aria-label="More"
              className="w-10 h-10 text-lg font-medium hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: "var(--text-primary)" }}
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PurchaseActions({ product, qty, setQty, inStock, mixing, inCart, adding, wishlisted, onAddToCart, onBuyNow, onWishlist }) {
  const availableQty = stockQuantity(product);
  return (
    <>
      <div className="py-3 border-y" style={{ borderColor: "var(--border)" }}>
        <div className="text-3xl font-bold" style={{ color: "var(--brand-primary)" }}>
          <ProductPrice product={product} />
        </div>
        <p
          className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold px-2.5 py-1 rounded"
          style={{
            background: inStock ? "color-mix(in srgb, #16a34a 12%, transparent)" : "color-mix(in srgb, #dc2626 12%, transparent)",
            color: inStock ? "#16a34a" : "#dc2626",
          }}
        >
          {inStock ? (
            <>
              <CheckIcon className="w-3.5 h-3.5" /> In stock ({availableQty} available)
            </>
          ) : (
            "Out of stock"
          )}
        </p>
      </div>

      <QuantityPicker {...{ product, qty, setQty, inStock, mixing, inCart }} />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={adding || !inStock}
          className="btn-primary flex-1 py-3 disabled:opacity-50"
        >
          <ShoppingCartIcon className="w-5 h-5" />
          {adding ? "Adding…" : "Add to cart"}
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock}
          className="btn-primary flex-1 py-3 disabled:opacity-50"
          style={{ background: "var(--brand-secondary)", color: "var(--text-on-brand)" }}
        >
          Buy now
        </button>
        <button
          type="button"
          onClick={onWishlist}
          className="btn-outline py-3 px-4 shrink-0"
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          {wishlisted ? (
            <HeartSolid className="w-5 h-5 text-red-500" />
          ) : (
            <HeartIcon className="w-5 h-5" />
          )}
        </button>
      </div>
    </>
  );
}

const ProductDetailPage = () => {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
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
  const [picked, setPicked] = React.useState({ product: null, color: null });
  const [colorMissing, setColorMissing] = React.useState(false);
  const colorRef = React.useRef(null);
  const colors = React.useMemo(() => productColors(images), [images]);
  // One colour needs no question. A choice belongs to the product it was made on.
  const color = colors.length === 1 ? colors[0].name : picked.product === product?.id ? picked.color : null;
  // Several colours: any number of each, starting from what the minimum order still needs.
  const mixing = colors.length > 1;
  const minimum = minimumOrderQuantity(product);
  const qty = mixing ? (requestedQty ?? Math.max(1, minimum - inCart)) : Math.max(minimum, requestedQty ?? 1);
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
              params: { category_id: p.category_id, per_page: 9, currency_id: selectedCurrencyId },
            })
            .then((relRes) => {
              if (cancelled) return;
              setRelatedProducts(asList(relRes.data.products).filter((row) => row.id !== p.id).slice(0, 8));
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

  const pickColor = (name) => {
    setPicked({ product: product.id, color: name });
    setColorMissing(false);
  };

  /** Never guess a colour: ask, and bring the choices into view. */
  const needsColor = () => {
    if (!colors.length || color) return false;
    setColorMissing(true);
    colorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  };

  const handleAddToCart = async () => {
    if (!product || !canOrderMinimum(product) || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    setAdding(true);
    const added = await addItem(product.id, qty, selectedCurrencyId, color);
    if (added && mixing) setQty(null);
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (!product || !canOrderMinimum(product) || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    setAdding(true);
    const ready = await ensureItem(product.id, qty, selectedCurrencyId, color);
    setAdding(false);
    // Not enough for the minimum yet: the cart says how many more.
    if (ready) navigate(unitsInCart(useCartStore.getState().items, product.id) < minimum ? "/cart" : "/checkout");
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate("/auth/login");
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
      navigate("/auth/login");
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

  const purchaseProps = {
    product,
    qty,
    setQty,
    inStock,
    mixing,
    inCart,
    adding,
    wishlisted,
    onAddToCart: handleAddToCart,
    onBuyNow: handleBuyNow,
    onWishlist: handleWishlist,
  };

  return (
    <div className="space-y-10 pb-24 md:pb-0">
      <nav className="store-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/products">Shop</Link>
        {product.category_name && (
          <>
            <span>/</span>
            <Link to={`/categories/${product.category_slug ?? ""}`}>{product.category_name}</Link>
          </>
        )}
        <span>/</span>
        <span className="line-clamp-1" style={{ color: "var(--text-primary)" }}>
          {product.name}
        </span>
      </nav>

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
        <ProductImageGallery images={shownImages} alt={color ? `${product.name}, ${color}` : product.name} />

        <div className="space-y-4">
          {product.brand_name && (
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {product.brand_name}
            </p>
          )}
          <h1 className="text-xl md:text-3xl font-bold leading-tight" style={{ color: "var(--text-primary)" }}>
            {product.name}
          </h1>

          {reviews.length > 0 && (
            <div className="flex items-center gap-2">
              <StarRating rating={avgRating} />
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                {reviews.length} review{reviews.length !== 1 ? "s" : ""}
              </span>
            </div>
          )}

          {/* Mobile: price + stock above the fold — purchase via sticky bar */}
          <div className="pdp-mobile-summary md:hidden">
            <p className="pdp-mobile-summary__price"><ProductPrice product={product} /></p>
            <p
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded"
              style={{
                background: inStock ? "color-mix(in srgb, #16a34a 12%, transparent)" : "color-mix(in srgb, #dc2626 12%, transparent)",
                color: inStock ? "#16a34a" : "#dc2626",
              }}
            >
              {inStock ? (
                <>
                  <CheckIcon className="w-3 h-3" /> In stock
                </>
              ) : (
                "Out of stock"
              )}
            </p>
          </div>

          {colors.length > 0 && (
            <div ref={colorRef}>
              <ColorPicker colors={colors} value={color} onChange={pickColor} missing={colorMissing} />
            </div>
          )}

          <div className="md:hidden">
            <QuantityPicker {...purchaseProps} />
          </div>

          {/* Desktop / tablet purchase block */}
          <div className="hidden md:block">
            <PurchaseActions {...purchaseProps} />
          </div>

          {product.description && (
            <div className="pt-2">
              <h2 className="text-sm font-bold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
                Description
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sticky purchase bar — mobile only */}
      <div className="pdp-sticky-actions md:hidden" aria-label="Quick purchase">
        <p className="pdp-sticky-actions__price"><ProductPrice product={product} /></p>
        <div className="pdp-sticky-actions__row">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={adding || !inStock}
            className="btn-primary py-2.5 text-xs disabled:opacity-50"
          >
            {adding ? "Adding…" : "Add to cart"}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!inStock}
            className="btn-primary py-2.5 text-xs disabled:opacity-50"
            style={{ background: "var(--brand-secondary)", color: "var(--text-on-brand)" }}
          >
            Buy now
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            className="btn-outline p-2.5 shrink-0"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            {wishlisted ? (
              <HeartSolid className="w-5 h-5 text-red-500" />
            ) : (
              <HeartIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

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
            <Link to="/auth/login" className="btn-outline text-sm py-2 px-4">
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
                      <StarSolid className="w-6 h-6" style={{ color: "var(--brand-primary)" }} />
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
                    {new Date(r.created_at).toLocaleDateString()}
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
          <h2 className="text-lg font-bold tracking-tight mb-4" style={{ color: "var(--text-primary)" }}>
            You may also like
          </h2>
          <div className="product-listing-grid product-listing-grid--dense">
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
