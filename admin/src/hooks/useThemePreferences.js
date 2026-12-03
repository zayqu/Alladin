import React from "react";

const STORAGE_KEY = "alladin-admin-theme";

const getInitialMode = () => {
  const legacy = localStorage.getItem("darkMode");
  if (legacy === "true") return "dark";
  if (legacy === "false") return "light";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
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
    localStorage.setItem(STORAGE_KEY, mode);
    localStorage.setItem("darkMode", String(isDark));
  }, [isDark, mode]);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (mode === "system") {
        if (mq.matches) document.documentElement.classList.add("dark");
        else document.documentElement.classList.remove("dark");
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const toggleDark = React.useCallback(() => {
    setModeState((m) => (resolveDark(m) ? "light" : "dark"));
  }, []);

  const setMode = React.useCallback((next) => setModeState(next), []);

  return { mode, isDark, setMode, toggleDark, darkMode: isDark, setDarkMode: toggleDark };
}
