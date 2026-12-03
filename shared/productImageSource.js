import { isExternalMediaUrl, resolveMediaUrlForApi } from "./mediaUrl.js";

/** Max size for product image file uploads (2 MB). */
export const PRODUCT_IMAGE_UPLOAD_MAX_BYTES = 2 * 1024 * 1024;

export const PRODUCT_IMAGE_UPLOAD_MAX_LABEL = "2 MB";

/**
 * How the image is stored: Excel/external link vs file uploaded to our server.
 * @param {{ path?: string|null, image_url?: string|null, url?: string|null, source?: string|null }|null|undefined} image
 * @returns {"url"|"upload"|"unknown"}
 */
export function productImageSourceType(image) {
  if (image?.source === "url" || image?.source === "upload") {
    return image.source;
  }

  const path = String(image?.path ?? "").trim();
  if (path) {
    return "upload";
  }

  const url = String(image?.image_url ?? image?.url ?? "").trim();
  if (url && isExternalMediaUrl(url)) {
    return "url";
  }

  if (url) {
    return "upload";
  }

  return "unknown";
}

export function productImageDisplayUrl(image, apiOrigin) {
  return resolveMediaUrlForApi(image?.image_url || image?.url || image?.path || "", apiOrigin);
}

export function isWithinProductImageUploadLimit(fileSizeBytes) {
  return Number(fileSizeBytes) > 0 && Number(fileSizeBytes) <= PRODUCT_IMAGE_UPLOAD_MAX_BYTES;
}

/** Split a comma-separated image URL field (same format as Excel import). */
export function parseCommaSeparatedImageUrls(value) {
  if (value == null || value === "") return [];
  const parts = String(value).split(/\s*,\s*/);
  return parts.map((part) => part.trim()).filter(Boolean);
}
