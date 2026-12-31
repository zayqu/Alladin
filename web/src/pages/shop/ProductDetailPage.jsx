import React from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useReturnHere } from "@/utils/signInReturn.js";
import { HeartIcon, ShareIcon, StarIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { REQUESTS } from "@shared/requests.js";
import { REVIEWS, reviewCount } from "@shared/reviews.js";
import { useProductReviews } from "@/hooks/useProductReviews.js";
import { CHAT } from "@shared/messages.js";
import NotFoundPage from "@/pages/shop/NotFoundPage.jsx";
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
import { BUY_NOW, CATALOG_LIST, quantityHelp } from "@shared/storefrontLabels.js";
import ColorQuantities from "@/components/shop/ColorQuantities.jsx";
import { deliveryText } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { dateLocale } from "@shared/i18n/translate.js";

const StarRating = ({ rating, size = "w-4 h-4" }) => (
  <div role="img" aria-label={`${rating} of 5 stars`} className="flex items-center gap-0.5">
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

function ProductDetail({ idOrSlug }) {
  const navigate = useNavigate();
  const delivery = deliveryText(useStoreThemeStore((s) => s.brand));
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
  const reviews = useProductReviews(idOrSlug);
  const [images, setImages] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [requestedQty, setQty] = React.useState(null);
  const inCart = useCartStore((s) => unitsInCart(s.items, product?.id));
  const [adding, setAdding] = React.useState(false);
  const [picked, setPicked] = React.useState({ product: null, color: null, quantities: {} });
  const [colorMissing, setColorMissing] = React.useState(false);
  /** What was wrong with the last typed number. The first press on a button only says so. */
  const [quantityProblem, setQuantityProblem] = React.useState("");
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
  const help = quantityHelp({ chosen: qty, inCart, minimum, anyColor: mixing });
  const shownImages = React.useMemo(() => imagesForColor(images, color), [images, color]);

  const wishlisted = React.useMemo(
    () => product && wishlistItems.some((i) => (i.product_id ?? i.id) === product.id),
    [product, wishlistItems]
  );

  // From an email or an order: the form is open and in view.
  const [params] = useSearchParams();
  const asked = params.get("review") === "1";
  const [showReviewForm, setShowReviewForm] = React.useState(asked && isAuthenticated);
  const reviewRef = React.useRef(null);
  const ready = Boolean(product);
  React.useEffect(() => { if (asked && ready) reviewRef.current?.scrollIntoView({ block: "start" }); }, [asked, ready]);
  const [reviewForm, setReviewForm] = React.useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const [about, setAbout] = React.useState(null);
  usePageHead(product ? product.name : "", { about });

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        const pRes = await api.get(`/api/v1/getProductPublic/${idOrSlug}`);
        if (cancelled) return;
        const p = pRes.data.product ?? pRes.data;
        setProduct(p);
        setAbout(pRes.data.about ?? null);
        trackView(p);
        const imgs = pRes.data.images ?? [];
        setImages(imgs);
        setLoadError(false);
        if (p.category_id) {
          api
            .get("/api/v1/getProductsPublic", {
              params: { category_id: p.category_id, per_page: 5 },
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
        setProduct(null);
        setLoadError(!gone);
        if (gone) useRecentlyViewedStore.getState().forget(idOrSlug);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idOrSlug, trackView, attempt]);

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

  const numberWasWrong = () => {
    if (!quantityProblem) return false;
    showToast(`${quantityProblem} Check the number, then press again.`, "error");
    setQuantityProblem("");
    return true;
  };

  const handleAddToCart = async () => {
    if (numberWasWrong()) return;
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
    if (numberWasWrong()) return;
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

  /** The phone's own share menu (WhatsApp, SMS and so on). Browsers without one copy the link. */
  const handleShare = async () => {
    const url = `${window.location.origin}/products/${product.slug ?? product.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, text: `${product.name}, ${formatProductPrice(product.price, product.currency_code)}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Link copied. Paste it in a message.");
      }
    } catch (e) {
      if (e?.name !== "AbortError") showToast("Could not share. Copy the address of this page.", "error");
    }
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
      showToast(REVIEWS.thanks);
    } catch (error) {
      showToast(error.response?.data?.error ?? REVIEWS.notSent, "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <PageSpinner />;

  if (!product && !loadError) return <NotFoundPage title="Product not found" body="We no longer sell this product, or the address has a typing mistake." />;
  if (!product) {
    return (
      <div role="alert" className="py-24 text-center">
        <p className="text-lg" style={{ color: "var(--text-secondary)" }}>{CATALOG_LIST.loadErrorBody}</p>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="btn-primary mt-4">{CATALOG_LIST.retry}</button>
      </div>
    );
  }

  const inStock = canOrderMinimum(product);

  const stock = stockQuantity(product);
  const unitPrice = formatProductPrice(product.price, product.currency_code ?? "TZS");
  const orderPrice = formatLinePrice(product.price, qty, product.currency_code ?? "TZS");
  const buttons = (
    <>
      <button type="button" onClick={handleAddToCart} disabled={adding || !inStock} className="btn-soft w-full !px-2 disabled:opacity-50">
        {!inStock ? "Out of stock" : adding ? "Adding…" : "Add to cart"}
      </button>
      {inStock && <button type="button" onClick={handleBuyNow} disabled={adding} className="btn-primary !min-h-12 w-full !px-2 !text-base disabled:opacity-50">Buy now</button>}
    </>
  );

  return (
    <div className="space-y-10 pb-36 lg:pb-0">
      <nav className="store-breadcrumb !mb-6" aria-label="Breadcrumb">
        <Link to="/">Shop</Link>
        {product.category_name && (
          <>
            <span>/</span>
            <Link to={`/categories/${product.category_slug ?? product.category_id}`}>{product.category_name}</Link>
          </>
        )}
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)] lg:gap-16">
        <ProductImageGallery images={shownImages} alt={color ? `${product.name}, ${color}` : product.name} />

        <div className="space-y-6">
          <div>
            {product.brand_name && <p className="mb-1 text-sm" style={{ color: "var(--text-secondary)" }}>{product.brand_name}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="store-page-title" data-own="1">{product.name}</h1>
              <div className="-mr-2.5 -mt-1 flex shrink-0">
                <button type="button" onClick={handleShare} aria-label="Share this product" className="p-2.5">
                  <ShareIcon className="h-6 w-6" />
                </button>
                <button type="button" onClick={handleWishlist} aria-pressed={wishlisted} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className="p-2.5">
                  {wishlisted ? <HeartSolid className="h-6 w-6 text-red-500" /> : <HeartIcon className="h-6 w-6" />}
                </button>
              </div>
            </div>
            {product.description && <p className="mt-2 whitespace-pre-line text-[1.0625rem] leading-snug" style={{ color: "var(--text-secondary)" }} data-own="1">{product.description}</p>}
            {reviews.total > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <StarRating rating={Math.round(reviews.average)} />
                <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{reviews.average.toFixed(1)}, {reviewCount(reviews.total)}</span>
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
              <ColorQuantities onProblem={setQuantityProblem} colors={colors} quantities={own.quantities} max={stock ?? undefined} shown={color} onShow={showColor} onChange={setColorQuantity} missing={colorMissing} />
              <div className="mt-4 flex items-baseline justify-between gap-4" aria-live="polite">
                <span style={{ color: "var(--text-secondary)" }}>
                  {qty} {qty === 1 ? "piece" : "pieces"}{inCart > 0 ? `, ${inCart} in your cart` : ""}
                  {help && <strong className="block text-sm" style={{ color: "var(--text-primary)" }}>{help}</strong>}
                </span>
                <span className="text-[1.375rem] font-bold leading-tight">{orderPrice}</span>
              </div>
            </div>
          )}

          {inStock && !mixing && (
            <div>
              <p className="mb-2" style={{ color: "var(--text-secondary)" }}>Quantity</p>
              <div className="flex flex-wrap items-center gap-4">
                <QuantityStepper value={qty} min={minimum} max={stock ?? undefined} onChange={setQty} onProblem={setQuantityProblem} />
                <div>
                  <p className="text-[1.375rem] font-bold leading-tight" aria-live="polite">{orderPrice}</p>
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{unitPrice} each</p>
                </div>
              </div>
            </div>
          )}

          <div className="hidden space-y-3 lg:block">{buttons}</div>
          <Link to={`/account/requests/new?${new URLSearchParams({ product: product.id, name: product.name })}`} className="btn-soft block w-full text-center">{REQUESTS.askProduct}</Link>
          <WriteToUs product={product.id} label={CHAT.about} className="btn-outline w-full" />
        </div>
      </div>

      {/* Phones: always within reach, above the tab bar */}
      <div className="pdp-sticky-actions lg:hidden">
        {inStock && (
          <div className="mb-2 flex items-center justify-between gap-3" aria-hidden>
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{help || `${qty} ${qty === 1 ? "piece" : "pieces"}`}</span>
            <span className="shrink-0 font-bold">{orderPrice}</span>
          </div>
        )}
        <div className={inStock ? "grid grid-cols-2 gap-2" : ""}>{buttons}</div>
      </div>

      <section className="lg:max-w-[42rem]">
        <h2 className="store-section-title mb-3">Specifications</h2>
        <dl className="store-group">
          <Fact label="Colours" value={colors.map((c) => c.name).join(", ")} />
          <Fact label="Minimum order" value={`${minimum} ${minimum === 1 ? "piece" : "pieces"}`} />
          <Fact label="Brand" value={product.brand_name} />
          <Fact label="Delivery" value={delivery} />
          <Fact label="Availability" value={inStock ? "In stock" : "Out of stock"} />
        </dl>
      </section>

      <div ref={reviewRef} className="scroll-mt-32">
      <StorePanel
        title={reviews.rows ? `Customer reviews (${reviews.total})` : "Customer reviews"}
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
              <p id="review-rating" className="mb-1 text-sm font-medium" style={{ color: "var(--text-secondary)" }}>Rating</p>
              <div className="flex" role="group" aria-labelledby="review-rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className="p-1.5" aria-label={`${n} of 5 stars`} aria-pressed={n === reviewForm.rating} onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}>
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
              <label htmlFor="review-title" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Title
              </label>
              <input
                id="review-title"
                value={reviewForm.title}
                onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                className="store-input"
                placeholder="Summary"
              />
            </div>
            <div>
              <label htmlFor="review-review" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Review
              </label>
              <textarea
                id="review-review"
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

        {!reviews.rows ? (
          <div role="status" className="py-8 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
            <p>{reviews.failed ? REVIEWS.failed : REVIEWS.loading}</p>
            {reviews.failed && <button type="button" onClick={() => void reviews.more()} className="btn-outline mt-3 px-4 py-2 text-sm">{REVIEWS.retry}</button>}
          </div>
        ) : reviews.rows.length === 0 ? (
          <p className="text-center py-8 text-sm" style={{ color: "var(--text-muted)" }}>{isAuthenticated ? REVIEWS.none : REVIEWS.noneSignedOut}</p>
        ) : (
          <div className="space-y-4">
            {reviews.rows.map((r) => (
              <article key={r.id} className="border-t pt-4 first:border-t-0 first:pt-0" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                      {r.customer_name ?? "Customer"}
                    </p>
                    <StarRating rating={r.rating} size="w-3.5 h-3.5" />
                  </div>
                  <time className="text-xs shrink-0" style={{ color: "var(--text-muted)" }}>
                    {serverDate(r.created_at).toLocaleDateString(dateLocale())}
                  </time>
                </div>
                {r.title && (
                  <p className="font-semibold text-sm mb-1" style={{ color: "var(--text-primary)" }} data-own="1">
                    {r.title}
                  </p>
                )}
                {r.body && (
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }} data-own="1">
                    {r.body}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
        {reviews.rows && reviews.rows.length < reviews.total && (
          <div className="text-center">
            {reviews.failed && <p role="status" className="mb-2 text-sm" style={{ color: "var(--text-secondary)" }}>{REVIEWS.failed}</p>}
            <button type="button" disabled={reviews.busy} onClick={() => void reviews.more()} className="btn-outline px-4 py-2 text-sm disabled:opacity-50">{reviews.busy ? REVIEWS.loading : reviews.failed ? REVIEWS.retry : REVIEWS.more}</button>
          </div>
        )}
      </StorePanel>
      </div>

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
}

/** Every product starts fresh: no number, colour, photo or review stays behind from the one before. */
export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  return <ProductDetail key={idOrSlug} idOrSlug={idOrSlug} />;
}
