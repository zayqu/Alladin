import React from "react";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

const DEFAULT_FALLBACK = "/icon03.png";

export default function StoreLogo({ className = "", fallback = DEFAULT_FALLBACK }) {
  const logoUrl = useStoreThemeStore((s) => s.brand.logo_url);
  const src = logoUrl ? resolveMediaUrl(logoUrl) : fallback;

  return (
    <img
      src={src}
      alt=""
      className={className}
      onError={(e) => {
        if (e.currentTarget.src !== fallback && !e.currentTarget.dataset.fallback) {
          e.currentTarget.dataset.fallback = "1";
          e.currentTarget.src = fallback;
        }
      }}
    />
  );
}
