import React from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { updateFor } from "@shared/appUpdate.js";
import { APP_VERSION } from "../constants/config";
import { useStoreThemeStore } from "../stores/storeThemeStore";

const STORAGE_KEY = "alladin_update_later";
const LOOK_AGAIN_MS = 60 * 60 * 1000;

/** The new version to offer on this phone, and what "Later" does. */
export function useAppUpdate() {
  const brand = useStoreThemeStore((s) => s.brand);
  const [later, setLater] = React.useState(null);

  React.useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => setLater(raw ? JSON.parse(raw) : {})).catch(() => setLater({}));
  }, []);

  // Many people never close the app: look again when they come back to it.
  React.useEffect(() => {
    let looked = Date.now();
    const listener = AppState.addEventListener("change", (state) => {
      if (state !== "active" || Date.now() - looked < LOOK_AGAIN_MS) return;
      looked = Date.now();
      void useStoreThemeStore.getState().fetchTheme();
    });
    return () => listener.remove();
  }, []);

  const ios = Platform.OS === "ios";
  const update = later && Platform.OS !== "web" ? updateFor({
    installed: APP_VERSION,
    store: ios ? brand.ios_app_version : brand.android_app_version,
    url: ios ? brand.ios_app_url : brand.android_app_url,
    minimum: brand.app_minimum_version,
    laterAt: later.at,
    laterVersion: later.version,
  }) : null;

  const postpone = () => {
    const next = { version: update.version, at: Date.now() };
    setLater(next);
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  return { update, postpone };
}
