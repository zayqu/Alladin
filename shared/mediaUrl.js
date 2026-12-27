/** Extract `store/foo.png` from any stored media value. */
export function extractStorageRelativePath(path) {
  if (!path || typeof path !== "string") return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  const fromStorage = trimmed.match(/\/storage\/(.+)$/);
  if (fromStorage) return fromStorage[1];

  const fromMediaApi = trimmed.match(/\/api\/v1\/media\/(.+)$/);
  if (fromMediaApi) return fromMediaApi[1];

  if (!trimmed.includes("://") && !trimmed.startsWith("/")) {
    return trimmed.replace(/^\//, "");
  }

  return null;
}

/** External CDN / placeholder URLs that should not be rewritten. */
export function isExternalMediaUrl(path) {
  if (!path || typeof path !== "string") return false;
  const trimmed = path.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;

  return !trimmed.includes("/storage/") && !trimmed.includes("/api/v1/media/");
}

export function buildApiMediaUrl(relativePath, apiOrigin) {
  const base = String(apiOrigin || "").replace(/\/$/, "");
  const rel = String(relativePath || "").replace(/^\//, "");
  if (!base || !rel) return "";
  return `${base}/api/v1/media/${rel}`;
}

/** Resolve any API/local storage value to a browser-loadable URL via the API media route. */
export function resolveMediaUrlForApi(value, apiOrigin) {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (isExternalMediaUrl(trimmed)) return trimmed;

  const relative = extractStorageRelativePath(trimmed);
  if (relative) return buildApiMediaUrl(relative, apiOrigin);

  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  return buildApiMediaUrl(trimmed, apiOrigin);
}

/** Widths the server makes smaller copies in (StorefrontMediaController::WIDTHS). */
const PHOTO_WIDTHS = [180, 360, 540, 1000];

/** The smallest copy that is still sharp at this width in pixels. Photos of other websites stay as they are. */
export function sizedPhoto(url, pixels) {
  if (!url || !url.includes("/api/v1/media/") || url.includes("?") || /\.(svg|gif)$/i.test(url)) return url;
  return `${url}?w=${PHOTO_WIDTHS.find((width) => width >= pixels) ?? PHOTO_WIDTHS.at(-1)}`;
}

/** For `<img>`: the browser picks the copy that fits. `sizes` says how wide the photo is on the page. */
export function photoSources(url, sizes) {
  if (sizedPhoto(url, 1) === url) return { src: url };
  return { src: sizedPhoto(url, 540), srcSet: PHOTO_WIDTHS.map((width) => `${sizedPhoto(url, width)} ${width}w`).join(", "), sizes };
}
