import React from "react";
import { Link } from "react-router-dom";
import { brandLogoUrl } from "@/utils/catalogueMedia.js";

function BrandInitial({ name }) {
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
 * @param {"tile" | "chip"} variant — tile fills grid cell like category cards; chip for home row
 */
export default function BrandCard({ brand, variant = "tile" }) {
  const initialSrc = brandLogoUrl(brand);
  const [src, setSrc] = React.useState(initialSrc);
  const to = `/brands/${brand.slug ?? brand.id}`;

  React.useEffect(() => {
    setSrc(initialSrc);
  }, [initialSrc]);

  if (variant === "chip") {
    return (
      <Link to={to} className="product-card catalogue-chip transition-transform hover:-translate-y-0.5">
        <div className="catalogue-chip__media">
          {src ? (
            <img
              src={src}
              alt={brand.name}
              className="catalogue-chip__logo"
              loading="lazy"
              onError={() => setSrc(null)}
            />
          ) : (
            <BrandInitial name={brand.name} />
          )}
        </div>
        <span className="catalogue-chip__label" data-own="1">{brand.name}</span>
      </Link>
    );
  }

  return (
    <Link to={to} className="product-card catalogue-tile">
      <div className="catalogue-tile__media">
        {src ? (
          <img
            src={src}
            alt={brand.name}
            className="catalogue-tile__logo"
            loading="lazy"
            onError={() => setSrc(null)}
          />
        ) : (
          <div className="w-[72%] h-[72%]">
            <BrandInitial name={brand.name} />
          </div>
        )}
      </div>
      <div className="catalogue-tile__body">
        <h3 className="font-semibold text-sm leading-snug" style={{ color: "var(--text-primary)" }}>
          {brand.name}
        </h3>
      </div>
    </Link>
  );
}
