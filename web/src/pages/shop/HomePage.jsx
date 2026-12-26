import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore.js";
import { asList } from "@/utils/apiList.js";
import ProductCard from "@/components/shop/ProductCard.jsx";
import CategoryCard from "@/components/shop/CategoryCard.jsx";
import BrandCard from "@/components/shop/BrandCard.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import HomeHeroBanners from "@/components/shop/HomeHeroBanners.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { CATALOG_LIST, HOME_SECTIONS, SHOP_QUICK_LINKS } from "@shared/storefrontLabels.js";

function wishlistItemAsProduct(item) {
  return {
    ...item,
    primary_image: item.primary_image || item.cover_image_url || item.image_url || null,
    stock_quantity: item.stock_quantity,
  };
}

const HomePage = () => {
  const navigate = useNavigate();
  const isAuthenticated = useUserStore((s) => !!s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const viewed = useRecentlyViewedStore((s) => s.items);
  const recentlyViewed = React.useMemo(() => viewed.filter((p) => Number(p.price) > 0).slice(0, 8), [viewed]);
  const { banners } = useBanners(BANNER_PLACEMENTS.HOME_HERO);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [featuredProducts, setFeaturedProducts] = React.useState([]);
  const [newArrivals, setNewArrivals] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);

  React.useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [catRes, brandRes, featRes, newRes] = await Promise.all([
          api.get("/api/v1/getCategoriesPublic").catch(() => ({ data: {} })),
          api.get("/api/v1/getBrandsPublic", { params: { per_page: 24 } }).catch(() => ({ data: {} })),
          api.get("/api/v1/getProductsPublic", { params: { per_page: 12, currency_id: selectedCurrencyId } }),
          api.get("/api/v1/getProductsPublic", { params: { per_page: 12, sort: "new", currency_id: selectedCurrencyId } }),
        ]);
        setCategories(asList(catRes.data.categories));
        setBrands(asList(brandRes.data.brands));
        setFeaturedProducts(asList(featRes.data.products));
        setNewArrivals(asList(newRes.data.products));
        setLoadError(false);
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [selectedCurrencyId, attempt]);

  // The connection often comes back by itself: load again without the customer having to tap.
  React.useEffect(() => {
    if (!loadError || loading) return undefined;
    const timer = window.setTimeout(() => setAttempt((n) => n + 1), 10_000);
    return () => window.clearTimeout(timer);
  }, [loadError, loading]);

  const savedProducts = React.useMemo(
    () => (isAuthenticated ? wishlistItems.map(wishlistItemAsProduct).slice(0, 8) : []),
    [isAuthenticated, wishlistItems]
  );

  return (
    <div className="space-y-6 md:space-y-8">
      {!loading && banners.length > 0 ? <HomeHeroBanners banners={banners} /> : null}

      <nav
        className="flex flex-wrap gap-2 md:hidden"
        aria-label="Quick shop links"
      >
        {SHOP_QUICK_LINKS.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className="text-xs font-semibold px-3 py-2 rounded-full border transition-colors"
            style={{
              borderColor: "var(--border)",
              color: "var(--text-secondary)",
              background: "var(--bg-elevated)",
            }}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      {!loading && featuredProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              {HOME_SECTIONS.featured}
            </h2>
            <Link to="/products" className="flex items-center gap-1 text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
              {HOME_SECTIONS.viewAll} <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
          <div className="product-listing-grid product-listing-grid--dense">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {!loading && newArrivals.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              {HOME_SECTIONS.newArrivals}
            </h2>
            <Link to="/products?sort=new" className="flex items-center gap-1 text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
              {HOME_SECTIONS.viewAll} <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
          <div className="product-listing-grid product-listing-grid--dense">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {loading && <PageSpinner />}

      {!loading && savedProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              {HOME_SECTIONS.savedItems}
            </h2>
            <Link to="/account/wishlist" className="flex items-center gap-1 text-sm font-medium" style={{ color: "var(--brand-ink)" }}>
              {HOME_SECTIONS.viewWishlist} <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
          <div className="product-listing-grid product-listing-grid--dense">
            {savedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {!loading && !loadError && recentlyViewed.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              {HOME_SECTIONS.recentlyViewed}
            </h2>
          </div>
          <div className="product-listing-grid product-listing-grid--dense">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Compact category row — browse without dominating the page */}
      {categories.length > 0 && (
        <section className="overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
              {HOME_SECTIONS.categories}
            </h2>
            <Link to="/categories" className="text-xs font-semibold" style={{ color: "var(--brand-ink)" }}>
              {HOME_SECTIONS.viewAll}
            </Link>
          </div>
          <div className="catalogue-scroll-row -mx-4 px-4 sm:mx-0 sm:px-0">
            {categories.slice(0, 10).map((cat) => (
              <div key={cat.id} className="catalogue-scroll-item">
                <CategoryCard category={cat} variant="chip" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Compact brand row */}
      {brands.length > 0 && (
        <section className="overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
              {HOME_SECTIONS.brands}
            </h2>
            <Link to="/brands" className="text-xs font-semibold" style={{ color: "var(--brand-ink)" }}>
              {HOME_SECTIONS.viewAll}
            </Link>
          </div>
          <div className="catalogue-scroll-row -mx-4 px-4 sm:mx-0 sm:px-0">
            {brands.slice(0, 12).map((b) => (
              <div key={b.id} className="catalogue-scroll-item">
                <BrandCard brand={b} variant="chip" />
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && featuredProducts.length === 0 && newArrivals.length === 0 && (
        <div className="text-center py-16">
          <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
            {loadError ? `${CATALOG_LIST.loadErrorTitle}. ${CATALOG_LIST.loadErrorBody}` : "No products listed yet."}
          </p>
          <button type="button" onClick={() => (loadError ? setAttempt((n) => n + 1) : navigate("/categories"))} className="btn-outline text-sm">
            {loadError ? CATALOG_LIST.retry : "Browse categories"}
          </button>
        </div>
      )}

      {!loading && footerBanners.length > 0 ? (
        <BannerPlacementStrip banners={footerBanners} variant="compact" className="mt-6" />
      ) : null}
    </div>
  );
};

export default HomePage;
