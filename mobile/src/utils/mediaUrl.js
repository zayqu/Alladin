import { resolveMediaUrlForApi } from "@shared/mediaUrl.js";
import { API_BASE_URL } from "../constants/config.js";

export function resolveMediaUrl(value) {
  return resolveMediaUrlForApi(value, API_BASE_URL);
}
