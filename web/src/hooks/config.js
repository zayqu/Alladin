/** Same pattern as admin: VITE_* from .env.development / .env.production */
export const API_ORIGIN = import.meta.env.VITE_API_URL ?? "";

/** Trailing slash; use when composing storage URLs if needed */
export const IMAGE_BASE_URL = import.meta.env.VITE_IMAGE_BASE_URL ?? "";
