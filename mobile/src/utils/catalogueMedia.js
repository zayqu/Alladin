import { resolveMediaUrl } from "./mediaUrl.js";

/** Category / brand image fields from API (image_url, image, logo_url). */
export function categoryImageUrl(cat) {
  const raw = cat?.image_url || cat?.image || null;
  return raw ? resolveMediaUrl(raw) : null;
}

export function brandLogoUrl(brand) {
  const raw = brand?.logo_url || brand?.logo_path || null;
  return raw ? resolveMediaUrl(raw) : null;
}
