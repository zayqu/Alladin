import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import CategoryCard from "@/components/shop/CategoryCard.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { CATALOG_CROSS_LINKS, CATALOG_LIST, HOME_SECTIONS } from "@shared/storefrontLabels.js";

const CategoriesPage = () => {
  const { banners: categoryBanners } = useBanners(BANNER_PLACEMENTS.CATEGORY_BANNER);
  const [categories, setCategories] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    api
      .get("/api/v1/getCategoriesPublic")
      .then((r) => setCategories(asList(r.data.categories)))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;

  return (
    <div>
      {categoryBanners.length > 0 ? (
        <BannerPlacementStrip banners={categoryBanners} variant="wide" className="mb-4" />
      ) : null}
      <h1 className="store-page-title mb-2">All categories</h1>
      <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
        Pick a department to see its products
      </p>
      <p className="mb-8">
        <Link to="/brands" className="text-sm font-semibold" style={{ color: "var(--brand-ink)" }}>
          {CATALOG_CROSS_LINKS.browseBrands}
        </Link>
      </p>
      {categories.length === 0 ? (
        <div className="text-center py-24" style={{ color: "var(--text-muted)" }}>
          {loadError ? CATALOG_LIST.loadErrorBody : "No categories found"}
        </div>
      ) : (
        <div className="catalogue-browse-grid">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;
