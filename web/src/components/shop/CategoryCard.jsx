import React from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { categoryImageUrl } from "@/utils/catalogueMedia.js";
import { photoSources } from "@shared/mediaUrl.js";

/** Wide card: name and number of products on the left, photo on the right. White in dark mode too, like the photos. */
export default function CategoryCard({ category }) {
  const src = categoryImageUrl(category);
  const [broken, setBroken] = React.useState(null);
  const count = Number(category.product_count) || 0;
  return (
    <Link to={`/categories/${category.slug ?? category.id}`} className="category-card">
      <span className="category-card__text">
        <span>
          <span className="block text-xl font-bold leading-tight md:text-2xl" data-own="1">{category.name}</span>
          {count > 0 && <span className="mt-1 block" style={{ color: "#6b6b6b" }}>{count} {count === 1 ? "product" : "products"}</span>}
        </span>
        <span className="category-card__go" aria-hidden><ArrowRightIcon className="h-5 w-5" /></span>
      </span>
      {src && broken !== src && <img {...photoSources(src, "(min-width: 768px) 320px, 50vw")} alt="" loading="lazy" onError={() => setBroken(src)} />}
    </Link>
  );
}
