import React from "react";
import { Link } from "react-router-dom";
import { categoryImageUrl } from "@/utils/catalogueMedia.js";

function CategoryInitial({ name }) {
  return (
    <div
      className="w-full h-full rounded-full flex items-center justify-center text-2xl font-bold"
      style={{ background: "color-mix(in srgb, var(--brand-primary) 14%, var(--bg-elevated))", color: "var(--brand-ink)" }}
    >
      {(name || "?").charAt(0)}
    </div>
  );
}

/**
 * @param {"tile" | "chip"} variant — tile for browse grids; chip for compact home row
 * @param {boolean} compact — deprecated alias for variant="chip"
 */
export default function CategoryCard({ category, variant = "tile", compact = false }) {
  const initialSrc = categoryImageUrl(category);
  const [src, setSrc] = React.useState(initialSrc);
  const to = `/categories/${category.slug ?? category.id}`;
  const isChip = variant === "chip" || compact;

  React.useEffect(() => {
    setSrc(initialSrc);
  }, [initialSrc]);

  if (isChip) {
    return (
      <Link to={to} className="product-card catalogue-chip transition-transform hover:-translate-y-0.5">
        <div className="catalogue-chip__media">
          {src ? (
            <img
              src={src}
              alt={category.name}
              className="catalogue-chip__logo"
              loading="lazy"
              onError={() => setSrc(null)}
            />
          ) : (
            <CategoryInitial name={category.name} />
          )}
        </div>
        <span className="catalogue-chip__label">{category.name}</span>
      </Link>
    );
  }

  return (
    <Link to={to} className="product-card catalogue-tile">
      <div className="catalogue-tile__media">
        {src ? (
          <img
            src={src}
            alt={category.name}
            className="catalogue-tile__logo"
            loading="lazy"
            onError={() => setSrc(null)}
          />
        ) : (
          <div className="w-[72%] h-[72%]">
            <CategoryInitial name={category.name} />
          </div>
        )}
      </div>
      <div className="catalogue-tile__body">
        <h3 className="font-semibold text-sm leading-snug" style={{ color: "var(--text-primary)" }}>
          {category.name}
        </h3>
      </div>
    </Link>
  );
}
