import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { fetchCategories } from "@/api/catalogue.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore.js";
import { asList } from "@/utils/apiList.js";
import ProductCard from "@/components/shop/ProductCard.jsx";
import CantFind from "@/components/shop/CantFind.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import HomeHeroBanners from "@/components/shop/HomeHeroBanners.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { CATALOG_LIST, HOME_SECTIONS } from "@shared/storefrontLabels.js";

const ROWS = 6;

function ProductRow({ title, to, products }) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="store-section-title">{title}</h2>
        {to && <Link to={to} className="shrink-0 py-2 font-semibold" aria-label={`See all ${title}`}>See all</Link>}
      </div>
      <div className="product-listing-grid">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}

const categoryPath = (category) => `/categories/${category.slug ?? category.id}`;

/** One row of products per main category. */
export default function HomePage() {
  const viewed = useRecentlyViewedStore((s) => s.items);
  const recentlyViewed = React.useMemo(() => viewed.filter((p) => Number(p.price) > 0).slice(0, 4), [viewed]);
  const { banners } = useBanners(BANNER_PLACEMENTS.HOME_HERO);
  const [{ categories, rows }, setData] = React.useState({ categories: [], rows: [] });
  const [status, setStatus] = React.useState("loading");
  const [attempt, setAttempt] = React.useState(0);
  const welcome = useStoreThemeStore((s) => s.brand.welcome_message);
  // The shop as a whole, not this week's banner. The same words as StorefrontPage.php.
  usePageHead(welcome?.split(". ")[0].replace(/\.$/, ""));

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const all = await fetchCategories();
        const main = all.filter((c) => !all.some((parent) => parent.id === c.parent_id))
          .sort((a, b) => a.sort_order - b.sort_order || b.product_count - a.product_count);
        const shown = main.slice(0, ROWS);
        if (cancelled) return;
        // Rows appear as they arrive, in their own order. One that fails leaves the others alone.
        const loaded = {};
        const show = () => !cancelled && setData({ categories: main, rows: shown.filter((c) => loaded[c.id]?.length > 0).map((category) => ({ category, products: loaded[category.id] })) });
        show();
        const results = await Promise.allSettled(shown.map(async (category) => {
          const { data } = await api.get("/api/v1/getProductsPublic", { params: { category_id: category.id, per_page: 4 } });
          loaded[category.id] = asList(data.products);
          show();
        }));
        if (cancelled) return;
        if (results.length > 0 && results.every((r) => r.status === "rejected")) throw results[0].reason;
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [attempt]);

  // The connection often comes back by itself: load again without the customer having to tap.
  React.useEffect(() => {
    if (status !== "error") return undefined;
    const timer = window.setTimeout(() => setAttempt((n) => n + 1), 10_000);
    return () => window.clearTimeout(timer);
  }, [status, attempt]);

  return (
    <div className="space-y-8 md:space-y-10">
      <h1 className="store-page-title md:sr-only">Shop</h1>
      {banners.length > 0 ? <HomeHeroBanners banners={banners} /> : null}

      {categories.length > 1 && (
        <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" style={{ scrollbarWidth: "none" }}>
          <Link to="/products" className="store-chip">All</Link>
          {categories.map((c) => <Link key={c.id} to={categoryPath(c)} className="store-chip" data-own="1">{c.name}</Link>)}
        </nav>
      )}

      {rows.map(({ category, products }) => <ProductRow key={category.id} title={category.name} to={categoryPath(category)} products={products} />)}

      {status === "loading" && rows.length === 0 && <PageSpinner />}

      {rows.length === 0 && status !== "loading" && (
        <div className="py-16 text-center">
          <p className="mb-4" style={{ color: "var(--text-secondary)" }}>
            {status === "error" ? `${CATALOG_LIST.loadErrorTitle}. ${CATALOG_LIST.loadErrorBody}` : "No products listed yet."}
          </p>
          {status === "error" && <button type="button" onClick={() => setAttempt((n) => n + 1)} className="btn-outline">{CATALOG_LIST.retry}</button>}
        </div>
      )}

      {status === "ready" && recentlyViewed.length > 0 && <ProductRow title={HOME_SECTIONS.recentlyViewed} products={recentlyViewed} />}
      <CantFind />
    </div>
  );
}
