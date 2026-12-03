import api from "@/api/http";
import { asList } from "@/utils/apiList.js";

/** Storefront paths shared by web (React Router) and mobile (bannerLink). */
export const STATIC_BANNER_DESTINATIONS = [
  { value: "", label: "No link (display only)", group: "Pages" },
  { value: "/", label: "Home", group: "Pages" },
  { value: "/products", label: "All products", group: "Pages" },
  { value: "/products?sort=new", label: "New arrivals", group: "Pages" },
  { value: "/categories", label: "Categories", group: "Pages" },
  { value: "/brands", label: "Brands", group: "Pages" },
  { value: "/cart", label: "Shopping cart", group: "Pages" },
  { value: "/account/wishlist", label: "Wishlist", group: "Account" },
  { value: "/auth/login", label: "Sign in", group: "Account" },
  { value: "/auth/register", label: "Register", group: "Account" },
];

export const CUSTOM_BANNER_DESTINATION = "__custom__";

export function categoryBannerPath(category) {
  const slug = category?.slug?.trim();
  return slug ? `/categories/${slug}` : null;
}

export function brandBannerPath(brand) {
  const slug = brand?.slug?.trim();
  return slug ? `/brands/${slug}` : null;
}

export function groupBannerDestinations(options) {
  const groups = new Map();
  for (const opt of options) {
    const key = opt.group || "Other";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(opt);
  }
  return [...groups.entries()];
}

export function findBannerDestinationLabel(value, options) {
  if (!value?.trim()) return STATIC_BANNER_DESTINATIONS[0].label;
  const hit = options.find((o) => o.value === value);
  return hit?.label ?? value;
}

export async function loadBannerDestinationOptions() {
  const options = [...STATIC_BANNER_DESTINATIONS];

  try {
    const [catRes, brandRes] = await Promise.all([
      api.get("/api/v1/admin/getCategories", { params: { per_page: 500 } }),
      api.get("/api/v1/admin/getBrands", { params: { per_page: 500 } }),
    ]);

    for (const cat of asList(catRes.data.categories)) {
      const path = categoryBannerPath(cat);
      if (path) {
        options.push({ value: path, label: `Category: ${cat.name}`, group: "Categories" });
      }
    }

    for (const brand of asList(brandRes.data.brands)) {
      const path = brandBannerPath(brand);
      if (path) {
        options.push({ value: path, label: `Brand: ${brand.name}`, group: "Brands" });
      }
    }
  } catch {
    // Static pages still usable if catalogue fetch fails.
  }

  options.push({ value: CUSTOM_BANNER_DESTINATION, label: "Custom URL…", group: "Other" });
  return options;
}

export function resolveBannerDestinationValue(linkUrl, options) {
  const trimmed = linkUrl?.trim() ?? "";
  if (!trimmed) return "";
  if (options.some((o) => o.value === trimmed)) return trimmed;
  return CUSTOM_BANNER_DESTINATION;
}
