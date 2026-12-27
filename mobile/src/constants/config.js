import Constants from "expo-constants";
import { Platform } from "react-native";

const PRODUCTION_API_URL = "https://api.daraja.co.tz";
const DEV_API_PORT = 8002;

function lanHostFromExpo() {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.linkingUri;

  if (!hostUri) return null;
  const host = hostUri.split(":")[0];
  if (!host || host === "localhost" || host === "127.0.0.1") return null;
  return host;
}

/**
 * Dev API URL by runtime (Expo Go / `npx expo start` only — __DEV__ is true):
 * - iOS Simulator     → http://127.0.0.1:8001
 * - Android Emulator  → http://10.0.2.2:8001
 * - Physical device   → http://<your-mac-lan-ip>:8001
 *
 * Google Play / App Store builds (__DEV__ false) always use PRODUCTION_API_URL.
 * Override dev URL with EXPO_PUBLIC_API_URL in mobile/.env
 * Test prod API in Expo Go: EXPO_PUBLIC_FORCE_PRODUCTION_API=1
 */
function resolveDevApiBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  if (!Constants.isDevice) {
    if (Platform.OS === "android") {
      return `http://10.0.2.2:${DEV_API_PORT}`;
    }
    return `http://127.0.0.1:${DEV_API_PORT}`;
  }

  const lanHost = lanHostFromExpo();
  if (lanHost) {
    return `http://${lanHost}:${DEV_API_PORT}`;
  }

  return `http://127.0.0.1:${DEV_API_PORT}`;
}

function resolveApiBaseUrl() {
  if (!__DEV__) {
    return process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || PRODUCTION_API_URL;
  }

  const forceProd =
    process.env.EXPO_PUBLIC_FORCE_PRODUCTION_API === "1" ||
    process.env.EXPO_PUBLIC_FORCE_PRODUCTION_API === "true";
  if (forceProd) {
    return PRODUCTION_API_URL;
  }

  return resolveDevApiBaseUrl();
}

/** The version of the installed app, for example 1.1.0. */
export const APP_VERSION = Constants.expoConfig?.version ?? null;

/** Base URL for the Laravel API (no trailing slash). */
export const API_BASE_URL = resolveApiBaseUrl();

/** Public storefront URL for share links (no trailing slash). */
export const SHOP_WEB_URL = (process.env.EXPO_PUBLIC_SHOP_URL ?? "https://alladinevents.com").replace(/\/$/, "");
