import React from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import { useModalFocus } from "@/hooks/useModalFocus.js";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { isExternalBannerUrl, normalizeBannerHref } from "@/utils/bannerLink.js";

const STORAGE_KEY = "alladin_dismissed_banner_popups";

function readDismissed() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function dismissBanner(id) {
  const ids = readDismissed();
  if (!ids.includes(id)) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...ids, id]));
  }
}

export default function BannerPopup() {
  const { banners, loading } = useBanners(BANNER_PLACEMENTS.POPUP);
  const [dismissed, setDismissed] = React.useState(() => new Set(readDismissed()));

  const banner = React.useMemo(
    () => banners.find((b) => !dismissed.has(b.id)) ?? null,
    [banners, dismissed]
  );

  const close = () => {
    dismissBanner(banner?.id);
    setDismissed((prev) => new Set([...prev, banner?.id]));
  };
  const visible = !loading && Boolean(banner);
  const box = useModalFocus(visible, close);

  if (!visible) return null;

  const href = normalizeBannerHref(banner.link_url);
  const external = href && isExternalBannerUrl(href);

  const cta =
    href && banner.button_label?.trim() ? (
      external ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary text-sm px-5 py-2.5"
          onClick={close}
        >
          {banner.button_label.trim()}
        </a>
      ) : (
        <Link to={href} className="btn-primary text-sm px-5 py-2.5" onClick={close}>
          {banner.button_label.trim()}
        </Link>
      )
    ) : null;

  return (
    <div ref={box} tabIndex={-1} className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={banner.title || "Promotion"}>
      <button type="button" tabIndex={-1} aria-hidden className="absolute inset-0 bg-black/60" onClick={close} />
      <div
        className="relative w-full max-w-lg rounded-xl overflow-hidden border shadow-2xl"
        style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
      >
        <button
          type="button"
          onClick={close}
          className="absolute top-3 right-3 z-[2] p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70"
          aria-label="Close"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
        {banner.image_url ? (
          <img src={resolveMediaUrl(banner.image_url)} alt="" className="w-full aspect-[16/9] object-cover" />
        ) : null}
        <div className="p-5 space-y-2">
          <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
            {banner.title || "Promotion"}
          </p>
          {banner.subtitle?.trim() ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {banner.subtitle.trim()}
            </p>
          ) : null}
          {cta ? <div className="pt-2">{cta}</div> : null}
        </div>
      </div>
    </div>
  );
}
