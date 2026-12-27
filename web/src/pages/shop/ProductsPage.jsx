import React from "react";
import { Link, useSearchParams, useParams, useNavigate, useLocation } from "react-router-dom";
import api from "@/api/http.js";
import { fetchCategories } from "@/api/catalogue.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import NotFoundPage from "@/pages/shop/NotFoundPage.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { asList, paginatorMeta } from "@/utils/apiList.js";
import ProductCard from "@/components/shop/ProductCard.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import CatalogueFilters from "@/components/shop/CatalogueFilters.jsx";
import CantFind from "@/components/shop/CantFind.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { cleanPriceRange, priceRangeIn } from "@shared/productPriceMath.js";
import { PRODUCT_SORT_OPTIONS, CATALOG_LIST } from "@shared/storefrontLabels.js";

const SORT_OPTIONS = PRODUCT_SORT_OPTIONS;

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { idOrSlug } = useParams();
  const isBrandRoute = location.pathname.startsWith("/brands/");
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const currencies = useCurrencyStore((s) => s.list);
  const currency = currencies.find((c) => c.id === selectedCurrencyId);
  const { banners: sidebarBanners } = useBanners(BANNER_PLACEMENTS.SIDEBAR);

  const [products, setProducts] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [colors, setColors] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [retryToken, setRetryToken] = React.useState(0);
  const [showFilters, setShowFilters] = React.useState(false);

  const search = searchParams.get("search") ?? "";
  const sort = searchParams.get("sort") ?? "";
  const color = searchParams.get("color") ?? "";
  const minPrice = searchParams.get("min") ?? "";
  const maxPrice = searchParams.get("max") ?? "";
  // The currency the limits were typed in: it stays the same when the customer looks in another currency.
  const priceCurrency = searchParams.get("cur") ?? "";
  const shownPrice = priceRangeIn({ min: minPrice, max: maxPrice, code: priceCurrency }, currency, currencies);
  // Only a price limit depends on the currency, so changing it does not load the list again.
  const limitCurrencyId = (minPrice || maxPrice) && !priceCurrency ? selectedCurrencyId : null;
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const categoryParam = isBrandRoute
    ? ""
    : (searchParams.get("category") ?? "").trim() || (idOrSlug ?? "").trim() || "";
  const brandParam = isBrandRoute
    ? (idOrSlug ?? "").trim() || (searchParams.get("brand") ?? "").trim()
    : (searchParams.get("brand") ?? "").trim();

  React.useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
    api.get("/api/v1/getBrandsPublic", { params: { per_page: 100 } }).then((r) => setBrands(asList(r.data.brands))).catch(() => {});
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setLoadError(false);
      const params = { page, per_page: 20 };
      if (search) params.search = search;
      if (sort) params.sort = sort;
      if (color) params.color = color;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;
      // The limits are in the currency they were typed in; an older link without it means the one on screen.
      if (minPrice || maxPrice) Object.assign(params, priceCurrency ? { price_currency: priceCurrency } : { currency_id: limitCurrencyId });
      if (categoryParam) params.category = categoryParam;
      if (brandParam) params.brand = brandParam;
      try {
        const r = await api.get("/api/v1/getProductsPublic", { params });
        if (cancelled) return;
        const rawProducts = r.data.products;
        setProducts(asList(rawProducts));
        setMeta(paginatorMeta(rawProducts));
        setColors(r.data.colors ?? []);
      } catch {
        if (!cancelled) {
          setProducts([]);
          setMeta(null);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [search, sort, page, categoryParam, brandParam, color, minPrice, maxPrice, priceCurrency, limitCurrencyId, retryToken]);

  const setParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next);
  };

  const goToCategorySlug = (slugOrId) => {
    const next = new URLSearchParams(searchParams);
    next.delete("category");
    next.delete("brand");
    next.delete("color");
    next.delete("page");
    const qs = next.toString();
    if (!slugOrId) {
      navigate(`/products${qs ? `?${qs}` : ""}`);
      return;
    }
    navigate(`/categories/${slugOrId}${qs ? `?${qs}` : ""}`);
  };

  const goToBrandSlug = (slugOrId) => {
    const next = new URLSearchParams(searchParams);
    next.delete("category");
    next.delete("brand");
    next.delete("color");
    next.delete("page");
    const qs = next.toString();
    if (!slugOrId) {
      navigate(`/products${qs ? `?${qs}` : ""}`);
      return;
    }
    navigate(`/brands/${slugOrId}${qs ? `?${qs}` : ""}`);
  };

  const setPrice = (typed) => {
    // Leaving the fields as they were keeps the limits exactly, without rounding them again.
    if (typed.min === shownPrice.min && typed.max === shownPrice.max) return;
    const { min, max } = cleanPriceRange(typed.min, typed.max);
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of [["min", min], ["max", max], ["cur", min || max ? shownPrice.code || currency?.code : ""]]) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    setSearchParams(next);
  };

  const pageLink = (p) => {
    const next = new URLSearchParams(searchParams);
    if (p > 1) next.set("page", p);
    else next.delete("page");
    const query = next.toString();
    return `${location.pathname}${query ? `?${query}` : ""}`;
  };

  const activeCategory = categories.find(
    (c) => c.slug === categoryParam || String(c.id) === String(categoryParam)
  );
  const activeBrand = brands.find((b) => b.slug === brandParam || String(b.id) === String(brandParam));

  const title = activeBrand?.name ?? activeCategory?.name ?? (search ? `Results for “${search}”` : "All products");
  const filtered = Boolean(search || sort || color || minPrice || maxPrice || (!idOrSlug && (categoryParam || brandParam)));
  const known = !idOrSlug || activeCategory || activeBrand;
  usePageHead(known ? `${title}${page > 1 ? `, page ${page}` : ""}` : "", { noindex: filtered || (!loading && !loadError && products.length === 0), page });
  // On a category or brand page, that page itself is not a filter to clear.
  const active = [idOrSlug ? "" : categoryParam, idOrSlug ? "" : brandParam, color, minPrice || maxPrice].filter(Boolean).length;
  const clearFilters = () => {
    const keep = new URLSearchParams([["search", search], ["sort", sort]].filter(([, value]) => value)).toString();
    navigate(`${location.pathname}${keep ? `?${keep}` : ""}`);
  };
  const filters = (
    <CatalogueFilters
      categories={categories}
      brands={brands}
      colors={colors}
      currencyCode={shownPrice.code || currency?.code}
      values={{ category: activeCategory?.slug ?? categoryParam, brand: activeBrand?.slug ?? brandParam, color, min: shownPrice.min, max: shownPrice.max }}
      active={active}
      onCategory={goToCategorySlug}
      onBrand={goToBrandSlug}
      onColor={(value) => setParam("color", value)}
      onPrice={setPrice}
      onClear={clearFilters}
    />
  );

  // A category or brand that does not exist: the lists are here and it is not in them.
  if (idOrSlug && !known && !loading && !loadError && products.length === 0 && (isBrandRoute ? brands : categories).length > 0) return <NotFoundPage />;

  return (
    <div className="min-w-0 w-full">
      <nav className="store-breadcrumb mb-3" aria-label="Breadcrumb">
        <Link to="/">Shop</Link>
        {activeCategory?.parent_name && <><span>/</span><Link to={`/categories/${categories.find((c) => c.id === activeCategory.parent_id)?.slug ?? activeCategory.parent_id}`}>{activeCategory.parent_name}</Link></>}
        <span>/</span>
        <span aria-current="page">{title}</span>
      </nav>
      <h1 className="store-page-title mb-4">{title}</h1>

      {sidebarBanners.length > 0 ? <BannerPlacementStrip banners={sidebarBanners} variant="wide" className="mb-6 lg:hidden" /> : null}

      <div className="gap-10 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:items-start">
        <aside className="hidden lg:block" aria-label="Filters">
          {filters}
          <BannerPlacementStrip banners={sidebarBanners} variant="sidebar" />
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p role="status" style={{ color: "var(--text-secondary)" }}>{meta && !loading ? `${meta.total} product${meta.total !== 1 ? "s" : ""}` : ""}</p>
            <div className="flex items-center gap-2">
              <label className="flex items-center font-semibold">
                <span className="hidden sm:inline">Sort:</span>
                <select value={sort} onChange={(e) => setParam("sort", e.target.value)} aria-label="Sort" className="min-h-11 bg-transparent pl-1 font-semibold">
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value} style={{ color: "#1a1a1a" }}>{o.label}</option>)}
                </select>
              </label>
              <div className="lg:hidden">
                <button type="button" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)} className="btn-soft">
                  Filters{active > 0 ? ` · ${active}` : ""}
                </button>
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="mb-6 lg:hidden">
              {filters}
              <button type="button" onClick={() => setShowFilters(false)} className="btn-primary mt-4 w-full">
                {meta && !loading ? `Show ${meta.total} product${meta.total !== 1 ? "s" : ""}` : "Show products"}
              </button>
            </div>
          )}

          {loading ? (
            <PageSpinner />
          ) : products.length === 0 ? (
            <div className="py-16 text-center">
              <h2 className="store-section-title">{loadError ? CATALOG_LIST.loadErrorTitle : CATALOG_LIST.emptyTitle}</h2>
              <p className="mt-2" style={{ color: "var(--text-secondary)" }}>{loadError ? CATALOG_LIST.loadErrorBody : CATALOG_LIST.emptyBody}</p>
              {loadError && <button type="button" onClick={() => setRetryToken((t) => t + 1)} className="btn-outline mt-4">{CATALOG_LIST.retry}</button>}
              {!loadError && active > 0 && <button type="button" onClick={clearFilters} className="btn-outline mt-4">Clear filters</button>}
            </div>
          ) : (
            <>
              <div className="product-listing-grid product-listing-grid--3">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              {meta && meta.last_page > 1 && (
                <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-3">
                  {page > 1 ? <Link to={pageLink(page - 1)} rel="prev" className="btn-outline">Previous</Link> : null}
                  <span className="px-2 text-sm" style={{ color: "var(--text-secondary)" }}>Page {page} of {meta.last_page}</span>
                  {page < meta.last_page ? <Link to={pageLink(page + 1)} rel="next" className="btn-outline">Next</Link> : null}
                </nav>
              )}
            </>
          )}
          {!loading && !loadError && <div className="mt-10"><CantFind /></div>}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
