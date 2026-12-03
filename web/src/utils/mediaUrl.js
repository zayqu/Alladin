import { resolveMediaUrlForApi } from "@shared/mediaUrl.js";
import { API_ORIGIN } from "@/hooks/config.js";

export function resolveMediaUrl(value) {
  return resolveMediaUrlForApi(value, API_ORIGIN);
}
