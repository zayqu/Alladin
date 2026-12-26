import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import CantFind from "@/components/shop/CantFind.jsx";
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
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h1 className="store-page-title">Categories</h1>
        <Link to="/brands" className="text-sm font-semibold">{CATALOG_CROSS_LINKS.browseBrands}</Link>
      </div>
      {categories.length === 0 ? (
        <div className="text-center py-24" style={{ color: "var(--text-muted)" }}>
          {loadError ? CATALOG_LIST.loadErrorBody : "No categories found"}
        </div>
      ) : (
        <div className="category-cards">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      )}
      <div className="mt-10"><CantFind /></div>
    </div>
  );
};

export default CategoriesPage;
