import React from "react";
import { STORE_CSS } from "@shared/design-tokens/theme.js";
import { categoryImageUrl, brandLogoUrl } from "@/utils/catalogueMedia.js";

const v = (name) => `var(${name})`;

const panelStyle = {
  position: "sticky",
  top: v(STORE_CSS.stickyOffset),
  padding: v(STORE_CSS.filterPanelPadding),
  background: "var(--bg-elevated)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-card)",
};

const headingStyle = {
  margin: "0 0 0.5rem",
  paddingBottom: "0.5rem",
  borderBottom: "1px solid var(--border)",
  fontSize: "0.75rem",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  color: "var(--text-muted)",
};

const listStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  maxHeight: v(STORE_CSS.filterListMaxHeight),
  overflowY: "auto",
  overflowX: "hidden",
  margin: 0,
  padding: 0,
  listStyle: "none",
};

const thumbBoxStyle = {
  width: v(STORE_CSS.filterThumbSize),
  height: v(STORE_CSS.filterThumbSize),
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  background: "var(--bg-muted)",
};

function FilterThumb({ src, label, objectFit = "cover" }) {
  const [failed, setFailed] = React.useState(false);

  if (src && !failed) {
    return (
      <span style={thumbBoxStyle}>
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit }}
        />
      </span>
    );
  }

  return (
    <span style={thumbBoxStyle} aria-hidden>
      <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--text-muted)" }}>
        {(label || "?").charAt(0)}
      </span>
    </span>
  );
}

function FilterItem({ active, onClick, thumbSrc, thumbLabel, objectFit, children }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.625rem",
          width: "100%",
          minHeight: v(STORE_CSS.filterItemMinHeight),
          padding: "0.5rem 0.625rem",
          fontSize: "0.8125rem",
          lineHeight: 1.25,
          textAlign: "left",
          border: "none",
          borderRadius: "var(--radius-sm)",
          cursor: "pointer",
          background: active ? "color-mix(in srgb, var(--brand-primary) 12%, transparent)" : "transparent",
          color: active ? "var(--brand-primary)" : "var(--text-secondary)",
          fontWeight: active ? 600 : 400,
        }}
      >
        <FilterThumb key={thumbSrc || thumbLabel} src={thumbSrc} label={thumbLabel} objectFit={objectFit} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{children}</span>
      </button>
    </li>
  );
}

function FilterBlock({ title, children }) {
  return (
    <section className="store-filter-block">
      <h2 style={headingStyle}>{title}</h2>
      <ul style={listStyle}>{children}</ul>
    </section>
  );
}

export default function CatalogueFilterSidebar({
  brands = [],
  categories = [],
  brandParam = "",
  categoryParam = "",
  onBrandSelect,
  onCategorySelect,
  className = "",
}) {
  return (
    <aside
      className={className}
      style={{ width: v(STORE_CSS.filterSidebarWidth), flexShrink: 0 }}
      aria-label="Product filters"
    >
      <div style={panelStyle}>
        <FilterBlock title="Brands">
          <FilterItem active={!brandParam} onClick={() => onBrandSelect("")} thumbLabel="All">
            All brands
          </FilterItem>
          {brands.map((b) => {
            const slug = b.slug ?? String(b.id);
            const active = brandParam === slug || String(brandParam) === String(b.id);
            return (
              <FilterItem
                key={b.id}
                active={active}
                onClick={() => onBrandSelect(slug)}
                thumbSrc={brandLogoUrl(b)}
                thumbLabel={b.name}
                objectFit="contain"
              >
                {b.name}
              </FilterItem>
            );
          })}
        </FilterBlock>

        <FilterBlock title="Categories">
          <FilterItem active={!categoryParam} onClick={() => onCategorySelect("")} thumbLabel="All">
            All products
          </FilterItem>
          {categories.map((cat) => {
            const slug = cat.slug ?? String(cat.id);
            const active = categoryParam === slug || String(categoryParam) === String(cat.id);
            return (
              <FilterItem
                key={cat.id}
                active={active}
                onClick={() => onCategorySelect(slug)}
                thumbSrc={categoryImageUrl(cat)}
                thumbLabel={cat.name}
                objectFit="cover"
              >
                {cat.name}
              </FilterItem>
            );
          })}
        </FilterBlock>
      </div>
    </aside>
  );
}
