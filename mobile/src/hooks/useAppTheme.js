import { useMemo } from "react";
import { useColorScheme } from "react-native";
import { useThemePreferencesStore } from "../stores/themeStore";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { buildMobileColors } from "@shared/design-tokens/theme";

export function useAppTheme() {
  const mode = useThemePreferencesStore((s) => s.mode);
  const hydrated = useThemePreferencesStore((s) => s.hydrated);
  const systemScheme = useColorScheme();
  const brand = useStoreThemeStore((s) => s.brand);

  const isDark =
    mode === "dark" ? true : mode === "light" ? false : systemScheme === "dark";

  const colors = useMemo(() => buildMobileColors(isDark, brand), [isDark, brand]);

  const setMode = useThemePreferencesStore((s) => s.setMode);

  const toggleDark = () => {
    void setMode(isDark ? "light" : "dark");
  };

  return { isDark, mode, colors, hydrated, setMode, toggleDark, brand };
}
