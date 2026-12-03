import React from "react";
import { useSearchParams, useParams, useNavigate, useLocation } from "react-router-dom";
import { FunnelIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { asList, paginatorMeta } from "@/utils/apiList.js";
import ProductCard from "@/components/shop/ProductCard.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import CatalogueFilterSidebar from "@/components/shop/CatalogueFilterSidebar.jsx";
import BrandChipStrip from "@/components/shop/BrandChipStrip.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { PRODUCT_SORT_OPTIONS, CATALOG_LIST } from "@shared/storefrontLabels.js";

const SORT_OPTIONS = PRODUCT_SORT_OPTIONS;

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { idOrSlug } = useParams();
  const isBrandRoute = location.pathname.startsWith("/brands/");
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const { banners: sidebarBanners } = useBanners(BANNER_PLACEMENTS.SIDEBAR);

  const [products, setProducts] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [retryToken, setRetryToken] = React.useState(0);
  const [showFilters, setShowFilters] = React.useState(false);

  const search = searchParams.get("search") ?? "";
  const sort = searchParams.get("sort") ?? "";
  const page = Number(searchParams.get("page") ?? 1);
  const categoryParam = isBrandRoute
    ? ""
    : (searchParams.get("category") ?? "").trim() || (idOrSlug ?? "").trim() || "";
  const brandParam = isBrandRoute
    ? (idOrSlug ?? "").trim() || (searchParams.get("brand") ?? "").trim()
    : (searchParams.get("brand") ?? "").trim();

  React.useEffect(() => {
    void Promise.all([
      api.get("/api/v1/getCategoriesPublic"),
      api.get("/api/v1/getBrandsPublic", { params: { per_page: 100 } }),
    ])
      .then(([catRes, brandRes]) => {
        setCategories(asList(catRes.data.categories));
        setBrands(asList(brandRes.data.brands));
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setLoadError(false);
      const params = { page, per_page: 20, currency_id: selectedCurrencyId };
      if (search) params.search = search;
      if (sort) params.sort = sort;
      if (categoryParam) params.category = categoryParam;
      if (brandParam) {
        const b = brands.find((x) => x.slug === brandParam || String(x.id) === brandParam);
        if (b?.id) params.brand_id = b.id;
        else params.brand = brandParam;
      }
      try {
        const r = await api.get("/api/v1/getProductsPublic", { params });
        if (cancelled) return;
        const rawProducts = r.data.products;
        setProducts(asList(rawProducts));
        setMeta(paginatorMeta(rawProducts));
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
  }, [search, sort, page, categoryParam, brandParam, brands, selectedCurrencyId, retryToken]);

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
    next.delete("page");
    const qs = next.toString();
    if (!slugOrId) {
      navigate(`/products${qs ? `?${qs}` : ""}`);
      return;
    }
    navigate(`/categories/${slugOrId}${qs ? `?${qs}` : ""}`);
    setShowFilters(false);
  };

  const goToBrandSlug = (slugOrId) => {
    const next = new URLSearchParams(searchParams);
    next.delete("category");
    next.delete("brand");
    next.delete("page");
    const qs = next.toString();
    if (!slugOrId) {
      navigate(`/products${qs ? `?${qs}` : ""}`);
      return;
    }
    navigate(`/brands/${slugOrId}${qs ? `?${qs}` : ""}`);
    setShowFilters(false);
  };

  const setBrandFilter = (slugOrId) => {
    const next = new URLSearchParams(searchParams);
    next.delete("page");
    if (!slugOrId) next.delete("brand");
    else next.set("brand", slugOrId);
    setSearchParams(next);
  };

  const setPage = (p) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", p);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeCategory = categories.find(
    (c) => c.slug === categoryParam || String(c.id) === String(categoryParam)
  );
  const activeBrand = brands.find((b) => b.slug === brandParam || String(b.id) === String(brandParam));

  return (
    <div className="min-w-0 w-full">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="store-page-title">
            {activeBrand
              ? activeBrand.name
              : activeCategory
                ? activeCategory.name
                : search
                  ? `Results for “${search}”`
                  : "All Products"}
          </h1>
          {meta && (
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
              {meta.total} product{meta.total !== 1 ? "s" : ""}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className="store-select">
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="btn-outline text-sm py-2 px-3 lg:hidden flex items-center gap-2"
          >
            <FunnelIcon className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {!categoryParam && !isBrandRoute && !search && brands.length > 0 && (
        <BrandChipStrip
          brands={brands}
          brandParam={brandParam}
          onSelectAll={() => setBrandFilter("")}
          onSelectBrand={(b) => setBrandFilter(b.slug ?? String(b.id))}
        />
      )}

      {sidebarBanners.length > 0 ? (
        <BannerPlacementStrip banners={sidebarBanners} variant="wide" className="mb-6 lg:hidden" />
      ) : null}

      <div className="flex gap-6 items-start min-w-0 w-full">
        <div className={showFilters ? "block w-full shrink-0 lg:w-auto" : "hidden lg:block"}>
          <CatalogueFilterSidebar
            brands={brands}
            categories={categories}
            brandParam={brandParam}
            categoryParam={categoryParam}
            onBrandSelect={goToBrandSlug}
            onCategorySelect={goToCategorySlug}
          />
          <BannerPlacementStrip banners={sidebarBanners} variant="sidebar" />
        </div>

        <div className="flex-1 min-w-0 w-full">
          {loading ? (
            <PageSpinner />
          ) : products.length === 0 ? (
            <div
              className="text-center py-24 border"
              style={{ borderColor: "var(--border)", borderRadius: "var(--radius-md)", color: "var(--text-muted)" }}
            >
              <p className="font-bold" style={{ color: "var(--text-primary)" }}>
                {loadError ? CATALOG_LIST.loadErrorTitle : CATALOG_LIST.emptyTitle}
              </p>
              <p className="text-sm mt-2">
                {loadError ? CATALOG_LIST.loadErrorBody : CATALOG_LIST.emptyBody}
              </p>
              {loadError ? (
                <button
                  type="button"
                  onClick={() => setRetryToken((t) => t + 1)}
                  className="btn-outline text-sm py-2 px-4 mt-4"
                >
                  {CATALOG_LIST.retry}
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="product-listing-grid product-listing-grid--3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {meta && meta.last_page > 1 && (
                <div className="flex items-center justify-center gap-3 mt-10">
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                    className="btn-outline text-sm py-2 px-4 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm px-2" style={{ color: "var(--text-muted)" }}>
                    Page {page} of {meta.last_page}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= meta.last_page}
                    className="btn-outline text-sm py-2 px-4 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
