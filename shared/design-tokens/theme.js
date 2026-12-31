/**
 * Alladin design system — single source for web, admin (via CSS), and mobile.
 * Admin can override brand colors via store settings API.
 */

/** Sampled from brand logo assets (admin/public/logo.png, icon01.png). */
export const LOGO_PRIMARY = "#eaae36";
export const LOGO_PRIMARY_HOVER = "#d49a2e";
export const LOGO_SECONDARY = "#0a0a0a";

/** Text on brand secondary band (footer, nav, auth panel) — always light. */
export const ON_BRAND_TEXT = "#f5f5f5";
export const ON_BRAND_TEXT_MUTED = "rgba(245, 245, 245, 0.72)";

export const DEFAULT_BRAND = {
  primary_color: LOGO_PRIMARY,
  secondary_color: LOGO_SECONDARY,
  welcome_message: "",
};

/**
 * Semantic palette (light / dark surfaces) — not overridden by admin.
 * Apple-style calm greys, matching the admin panel and the mobile app
 * (see buildMobileColors below) so all three surfaces read as one brand.
 */
export const SURFACE_TOKENS = {
  light: {
    bgBase: "#f5f5f5",
    bgMuted: "#e5e5e5",
    bgElevated: "#ffffff",
    bgInverse: LOGO_SECONDARY,
    textPrimary: "#1a1a1a",
    textSecondary: "#525252",
    textMuted: "#656565",
    textInverse: "#fafafa",
    onBrandText: ON_BRAND_TEXT,
    onBrandTextMuted: ON_BRAND_TEXT_MUTED,
    border: "#e5e5e5",
    borderStrong: "#8a8a8a",
    shadow: "none",
    shadowLg: "0 8px 24px rgba(0,0,0,0.1)",
  },
  dark: {
    bgBase: "#000000",
    bgMuted: "#2c2c2e",
    bgElevated: "#1c1c1e",
    bgInverse: "#f5f5f5",
    textPrimary: "#ffffff",
    textSecondary: "#a1a1a6",
    textMuted: "#9d9da3",
    textInverse: "#1a1a1a",
    onBrandText: ON_BRAND_TEXT,
    onBrandTextMuted: ON_BRAND_TEXT_MUTED,
    border: "#38383a",
    borderStrong: "#86868b",
    shadow: "none",
    shadowLg: "0 8px 24px rgba(0,0,0,0.5)",
  },
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
};

/** Storefront layout — web CSS vars (not overridden by admin brand). */
export const STORE_LAYOUT = {
  filterSidebarWidth: "16rem",
  filterListMaxHeight: "12.5rem",
  filterItemMinHeight: "2.5rem",
  filterThumbSize: "1.75rem",
  stickyOffset: "7rem",
  filterPanelPadding: "1rem",
  filterSectionGap: "0.75rem",
  mobileNavHeight: "4.25rem",
  catalogueTileAspect: "1",
  catalogueBrowseGap: "1.25rem",
};

/** CSS custom property names for storefront layout (use with var()). */
export const STORE_CSS = {
  filterSidebarWidth: "--store-filter-sidebar-width",
  filterListMaxHeight: "--store-filter-list-max-height",
  filterItemMinHeight: "--store-filter-item-min-height",
  filterThumbSize: "--store-filter-thumb-size",
  stickyOffset: "--store-sticky-offset",
  filterPanelPadding: "--store-filter-panel-padding",
  filterSectionGap: "--store-filter-section-gap",
  mobileNavHeight: "--store-mobile-nav-height",
  catalogueTileAspect: "--store-catalogue-tile-aspect",
  catalogueBrowseGap: "--store-catalogue-browse-gap",
};

function storeLayoutCssVars() {
  return {
    [STORE_CSS.filterSidebarWidth]: STORE_LAYOUT.filterSidebarWidth,
    [STORE_CSS.filterListMaxHeight]: STORE_LAYOUT.filterListMaxHeight,
    [STORE_CSS.filterItemMinHeight]: STORE_LAYOUT.filterItemMinHeight,
    [STORE_CSS.filterThumbSize]: STORE_LAYOUT.filterThumbSize,
    [STORE_CSS.stickyOffset]: STORE_LAYOUT.stickyOffset,
    [STORE_CSS.filterPanelPadding]: STORE_LAYOUT.filterPanelPadding,
    [STORE_CSS.filterSectionGap]: STORE_LAYOUT.filterSectionGap,
    [STORE_CSS.mobileNavHeight]: STORE_LAYOUT.mobileNavHeight,
    [STORE_CSS.catalogueTileAspect]: STORE_LAYOUT.catalogueTileAspect,
    [STORE_CSS.catalogueBrowseGap]: STORE_LAYOUT.catalogueBrowseGap,
  };
}

export function hexToRgb(hex) {
  const h = String(hex || "").replace("#", "");
  if (h.length !== 6) return null;
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function mixWithWhite(hex, amount = 0.15) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const r = Math.round(rgb.r + (255 - rgb.r) * amount);
  const g = Math.round(rgb.g + (255 - rgb.g) * amount);
  const b = Math.round(rgb.b + (255 - rgb.b) * amount);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** Dark text on gold primary buttons; white on deep primaries. */
export function contrastOnPrimary(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#ffffff";
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.55 ? LOGO_SECONDARY : "#ffffff";
}

export function darken(hex, amount = 0.12) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const f = 1 - amount;
  const r = Math.round(rgb.r * f);
  const g = Math.round(rgb.g * f);
  const b = Math.round(rgb.b * f);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** `share` of the first colour, the rest of the second. */
export function mixWith(hex, other, share) {
  const [a, b] = [hexToRgb(hex), hexToRgb(other)];
  if (!a || !b) return hex;
  return `#${["r", "g", "b"].map((c) => Math.round(a[c] * share + b[c] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
}

export function rgbaFromHex(hex, alpha = 1) {
  const rgb = hexToRgb(hex);
  if (!rgb) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

/**
 * Build mobile color map from brand + light/dark mode.
 */
export function buildMobileColors(isDark, brand = DEFAULT_BRAND) {
  const surfaces = isDark ? SURFACE_TOKENS.dark : SURFACE_TOKENS.light;
  const primary = brand.primary_color || DEFAULT_BRAND.primary_color;
  return {
    btnOnPrimary: contrastOnPrimary(primary),
    // App screens: white cards on the iOS light grey; in the dark, the iOS system greys on true black.
    bg: isDark ? "#000000" : "#f5f5f5",
    bgMuted: isDark ? "#2c2c2e" : "#e5e5e5",
    bgElevated: isDark ? "#1c1c1e" : "#ffffff",
    bgInverse: surfaces.bgInverse,
    surface: surfaces.bgMuted,
    border: isDark ? "#38383a" : "#e5e5e5",
    borderStrong: surfaces.borderStrong,
    text: isDark ? "#ffffff" : "#1a1a1a",
    muted: isDark ? "#a1a1a6" : "#525252",
    caption: isDark ? "#b8b8b8" : surfaces.textSecondary,
    textInverse: surfaces.textInverse,
    onBrand: surfaces.onBrandText ?? ON_BRAND_TEXT,
    onBrandMuted: surfaces.onBrandTextMuted ?? ON_BRAND_TEXT_MUTED,
    accent: primary,
    /** Gold for lines and marks that must be seen: deep enough on white, the brand gold in the dark. */
    accentInk: isDark ? primary : mixWith(primary, "#1d1005", 0.52),
    accentHover: darken(primary, 0.1),
    accentSoft: isDark ? rgbaFromHex(primary, 0.28) : mixWithWhite(primary, 0.88),
    primary: primary,
    secondary: brand.secondary_color || DEFAULT_BRAND.secondary_color,
    tabBarBg: isDark ? "#1c1c1e" : "#ffffff",
    headerBg: brand.secondary_color || DEFAULT_BRAND.secondary_color,
    /** Floating chips on product images — matches web `.dark .product-card__wishlist`. */
    overlayOnImage: isDark ? "rgba(44, 44, 46, 0.95)" : "rgba(255, 255, 255, 0.95)",
    overlayOnImageBorder: surfaces.border,
    dangerBg: isDark ? "#3a2322" : "#f8eeed",
    dangerText: isDark ? "#e58e87" : "#a8443e",
    success: isDark ? "#8fc2a4" : "#3c7355",
    successBg: isDark ? "#1d2b23" : "#edf4f0",
    sale: "#a8443e",
    shadow: surfaces.shadow,
  };
}

/**
 * CSS custom properties for web/admin document root.
 */
export function buildCssVarMap(brand = DEFAULT_BRAND, isDark = false) {
  const surfaces = isDark ? SURFACE_TOKENS.dark : SURFACE_TOKENS.light;
  const primary = brand.primary_color || DEFAULT_BRAND.primary_color;
  const secondary = brand.secondary_color || DEFAULT_BRAND.secondary_color;

  return {
    "--brand-primary": primary,
    "--brand-primary-hover": darken(primary, 0.1),
    "--brand-primary-soft": isDark ? "#2a2410" : mixWithWhite(primary, 0.88),
    "--brand-secondary": secondary,
    "--bg-base": surfaces.bgBase,
    "--bg-muted": surfaces.bgMuted,
    "--bg-elevated": surfaces.bgElevated,
    "--bg-inverse": surfaces.bgInverse,
    "--text-primary": surfaces.textPrimary,
    "--text-secondary": surfaces.textSecondary,
    "--text-muted": surfaces.textMuted,
    "--text-inverse": surfaces.textInverse,
    "--text-on-brand": surfaces.onBrandText,
    "--text-on-brand-muted": surfaces.onBrandTextMuted,
    "--btn-on-primary": contrastOnPrimary(primary),
    "--border": surfaces.border,
    "--border-strong": surfaces.borderStrong,
    "--shadow-card": surfaces.shadow,
    "--shadow-lg": surfaces.shadowLg,
    "--radius-sm": `${RADIUS.sm}px`,
    "--radius-md": `${RADIUS.md}px`,
    "--radius-lg": `${RADIUS.lg}px`,
    /* legacy aliases used in existing web components */
    "--bg-card": surfaces.bgElevated,
    "--bg-surface": surfaces.bgMuted,
    "--accent": primary,
    "--accent-hover": darken(primary, 0.1),
    ...storeLayoutCssVars(),
  };
}

export function applyCssVarsToElement(el, brand, isDark) {
  if (!el) return;
  const vars = buildCssVarMap(brand, isDark);
  Object.entries(vars).forEach(([key, value]) => {
    el.style.setProperty(key, value);
  });
}

export function normalizeBrandFromApi(settings) {
  if (!settings) return { ...DEFAULT_BRAND };
  return {
    primary_color: settings.primary_color || DEFAULT_BRAND.primary_color,
    secondary_color: settings.secondary_color || DEFAULT_BRAND.secondary_color,
    welcome_message: settings.welcome_message || DEFAULT_BRAND.welcome_message,
    store_name: settings.store_name,
    tagline: settings.tagline,
    logo_url: settings.logo_url,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    android_app_url: settings.android_app_url,
    ios_app_url: settings.ios_app_url,
    android_app_version: settings.android_app_version,
    ios_app_version: settings.ios_app_version,
    app_minimum_version: settings.app_minimum_version,
    delivery_time: settings.delivery_time || "",
    express_time: settings.express_time || "",
    orders_paused: settings.orders_paused === true,
    has_returns_policy: settings.has_returns_policy === true,
    has_terms: settings.has_terms === true,
    has_shipping_agents: settings.has_shipping_agents === true,
    google_review_url: settings.google_review_url || "",
  };
}

/** Behind product photos in light and dark mode: they are shot on white, so any other colour shows as strips. */
export const PHOTO_SURFACE = { bg: "#ffffff", text: "#1a1a1a", muted: "#6b6b6b" };
