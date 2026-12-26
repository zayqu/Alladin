import { Link } from "react-router-dom";
import { brandLogoUrl } from "@/utils/catalogueMedia.js";

export default function BrandChipStrip({ brands, brandParam, onSelectAll, onSelectBrand }) {
  if (!brands?.length) return null;

  const isAll = !brandParam;

  return (
    <div className="mb-5">
      <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
        Filter by brand
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
        <button
          type="button"
          onClick={onSelectAll}
          className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors"
          style={{
            borderColor: isAll ? "var(--accent)" : "var(--border)",
            background: isAll ? "color-mix(in srgb, var(--accent) 12%, transparent)" : "var(--bg-elevated)",
            color: isAll ? "var(--brand-ink)" : "var(--text-primary)",
          }}
        >
          All
        </button>
        {brands.slice(0, 16).map((b) => {
          const active = brandParam === b.slug || brandParam === String(b.id);
          const logo = brandLogoUrl(b);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBrand(b)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors max-w-[160px]"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                background: active ? "color-mix(in srgb, var(--accent) 12%, transparent)" : "var(--bg-elevated)",
                color: active ? "var(--brand-ink)" : "var(--text-primary)",
              }}
            >
              {logo ? (
                <img src={logo} alt="" className="w-4 h-4 object-contain shrink-0" />
              ) : (
                <span
                  className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold"
                  style={{ background: "var(--bg-muted)", color: "var(--brand-ink)" }}
                >
                  {b.name?.charAt(0) ?? "?"}
                </span>
              )}
              <span className="truncate">{b.name}</span>
            </button>
          );
        })}
        <Link
          to="/brands"
          className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold self-center"
          style={{ color: "var(--brand-ink)" }}
        >
          View all →
        </Link>
      </div>
    </div>
  );
}
