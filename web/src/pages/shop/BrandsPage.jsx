import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import BrandCard from "@/components/shop/BrandCard.jsx";
import ShopSearchWithSuggestions from "@/components/shop/ShopSearchWithSuggestions.jsx";
import { CATALOG_CROSS_LINKS, CATALOG_LIST } from "@shared/storefrontLabels.js";

const BrandsPage = () => {
  const [brands, setBrands] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    api
      .get("/api/v1/getBrandsPublic", { params: { per_page: 100 } })
      .then((r) => setBrands(asList(r.data.brands)))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;

  return (
    <div>
      <h1 className="store-page-title mb-2">Shop by brand</h1>
      <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
        Browse event furniture and decor by brand
      </p>
      <ShopSearchWithSuggestions variant="mobile" className="max-w-xl mb-4" />
      <p className="mb-8">
        <Link to="/categories" className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
          {CATALOG_CROSS_LINKS.browseCategories}
        </Link>
      </p>
      {brands.length === 0 ? (
        <p className="text-center py-20" style={{ color: "var(--text-muted)" }}>
          {loadError ? CATALOG_LIST.loadErrorBody : "No brands available"}
        </p>
      ) : (
        <div className="catalogue-browse-grid">
          {brands.map((b) => (
            <BrandCard key={b.id} brand={b} />
          ))}
        </div>
      )}
    </div>
  );
};

export default BrandsPage;
