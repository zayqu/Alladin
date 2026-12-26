import React from "react";
import { Link } from "react-router-dom";
import BannerCarousel from "@/components/shop/BannerCarousel.jsx";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { isExternalBannerUrl, normalizeBannerHref } from "@/utils/bannerLink.js";

function BannerLink({ banner, children, className, style }) {
  const href = normalizeBannerHref(banner.link_url);
  if (!href) return <div className={className} style={style}>{children}</div>;
  if (isExternalBannerUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={className} style={style}>
      {children}
    </Link>
  );
}

function SidebarBanner({ banner }) {
  return (
    <BannerLink
      banner={banner}
      className="block w-full rounded-lg overflow-hidden border transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      style={{ background: "var(--bg-card)", borderColor: "var(--border)" }}
    >
      <div className="flex gap-3 items-center p-2">
        <div className="w-16 h-12 shrink-0 rounded overflow-hidden" style={{ background: "var(--bg-muted)" }}>
          {banner.image_url ? (
            <img src={resolveMediaUrl(banner.image_url)} alt="" className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold line-clamp-2" style={{ color: "var(--text-primary)" }}>
            {banner.title || "Promotion"}
          </p>
          {banner.button_label?.trim() && banner.link_url?.trim() ? (
            <span className="text-[10px] font-semibold mt-0.5 inline-block" style={{ color: "var(--brand-ink)" }}>
              {banner.button_label} →
            </span>
          ) : null}
        </div>
      </div>
    </BannerLink>
  );
}

function FooterBanner({ banner }) {
  return (
    <BannerLink
      banner={banner}
      className="shrink-0 block min-w-[200px] max-w-[240px] w-[min(100%,240px)] snap-start rounded-lg border overflow-hidden transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      style={{ background: "var(--bg-card)", borderColor: "var(--border)" }}
    >
      <div className="flex items-center gap-3">
        <div className="w-20 h-14 shrink-0" style={{ background: "var(--bg-muted)" }}>
          {banner.image_url ? (
            <img src={resolveMediaUrl(banner.image_url)} alt="" className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div className="py-2 pr-3 flex-1 min-w-0">
          <p className="text-xs font-semibold line-clamp-2" style={{ color: "var(--text-primary)" }}>
            {banner.title || "Promotion"}
          </p>
          {banner.button_label?.trim() && banner.link_url?.trim() ? (
            <span className="text-[10px] font-semibold mt-1 inline-block" style={{ color: "var(--brand-ink)" }}>
              {banner.button_label} →
            </span>
          ) : null}
        </div>
      </div>
    </BannerLink>
  );
}

export default function BannerPlacementStrip({ banners, variant = "wide", className = "" }) {
  if (!banners?.length) return null;

  if (variant === "wide") {
    return (
      <BannerCarousel
        banners={banners}
        className={className}
        forceSingle
        compact
      />
    );
  }

  if (variant === "sidebar") {
    return (
      <div className={`space-y-2 mt-4 ${className}`}>
        {banners.map((b) => (
          <SidebarBanner key={b.id} banner={b} />
        ))}
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`overflow-hidden ${className}`}>
        <div className="catalogue-scroll-row">
          {banners.map((b) => (
            <FooterBanner key={b.id} banner={b} />
          ))}
        </div>
      </div>
    );
  }

  return null;
}
