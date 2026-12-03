import React from "react";
import { SHOP_THEME_STORAGE_KEY } from "@/constants/themeStorage.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";

const getInitialMode = () => {
  const stored = localStorage.getItem(SHOP_THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  if (stored === "true") return "dark";
  if (stored === "false") return "light";
  return "system";
};

const resolveDark = (mode) => {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

export function useThemePreferences() {
  const [mode, setModeState] = React.useState(getInitialMode);
  const isDark = resolveDark(mode);

  React.useEffect(() => {
    if (isDark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    localStorage.setItem(SHOP_THEME_STORAGE_KEY, mode);
    useStoreThemeStore.getState().applyToDocument();
  }, [isDark, mode]);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (mode === "system") {
        useStoreThemeStore.getState().applyToDocument();
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const setMode = React.useCallback((next) => {
    setModeState(next);
  }, []);

  const cycleMode = React.useCallback(() => {
    setModeState((m) => (m === "system" ? "light" : m === "light" ? "dark" : "system"));
  }, []);

  const toggleDark = React.useCallback(() => {
    setModeState((m) => (resolveDark(m) ? "light" : "dark"));
  }, []);

  return { mode, isDark, setMode, cycleMode, toggleDark };
}
