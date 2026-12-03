import React from "react";
import { TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../hooks/useAppTheme";

/** Icon-only light/dark toggle (matches web ThemeToggleButton). */
export default function ThemeToggleButton({ colors: colorsProp, size = 22, style }) {
  const { isDark, toggleDark, colors: themeColors } = useAppTheme();
  const colors = colorsProp ?? themeColors;
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <TouchableOpacity
      onPress={toggleDark}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={[{ padding: 8, alignItems: "center", justifyContent: "center" }, style]}
    >
      <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={size} color={colors.muted} />
    </TouchableOpacity>
  );
}
