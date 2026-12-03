/** Whether a banner link should open outside the SPA. */
export function isExternalBannerUrl(href) {
  return Boolean(href && /^https?:\/\//i.test(href));
}

/** Normalize stored link_url for in-app navigation (web router paths). */
export function normalizeBannerHref(href) {
  const trimmed = href?.trim();
  if (!trimmed) return null;
  if (isExternalBannerUrl(trimmed)) return trimmed;
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}
