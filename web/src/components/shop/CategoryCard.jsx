import React from "react";
import { Link } from "react-router-dom";
import { HiOutlineSquares2X2 } from "react-icons/hi2";
import { categoryImageUrl } from "@/utils/catalogueMedia.js";

/** Photo, name and how many products: the same look as a product card. */
export default function CategoryCard({ category }) {
  const src = categoryImageUrl(category);
  const [broken, setBroken] = React.useState(null);
  const count = Number(category.product_count) || 0;
  return (
    <article className="product-card">
      <Link to={`/categories/${category.slug ?? category.id}`} className="block min-w-0">
        <div className="product-card__image-wrap">
          {src && broken !== src ? (
            <img src={src} alt="" loading="lazy" className="h-full w-full object-contain" onError={() => setBroken(src)} />
          ) : (
            <span className="flex h-full items-center justify-center"><HiOutlineSquares2X2 className="h-10 w-10" style={{ color: "var(--text-muted)" }} aria-hidden /></span>
          )}
        </div>
        <h2 className="product-card__title !font-semibold">{category.name}</h2>
        {count > 0 && <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>{count} {count === 1 ? "product" : "products"}</p>}
      </Link>
    </article>
  );
}
