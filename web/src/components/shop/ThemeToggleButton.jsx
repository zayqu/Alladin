import { SunIcon, MoonIcon } from "@heroicons/react/24/outline";
import { useThemePreferences } from "@/hooks/useThemePreferences.js";

/**
 * Icon-only light/dark toggle (no "Light" / "Dark" label).
 */
export default function ThemeToggleButton({ className = "", iconClassName = "w-5 h-5" }) {
  const { isDark, toggleDark } = useThemePreferences();
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleDark}
      className={`inline-flex items-center justify-center rounded transition-colors hover:opacity-80 ${className}`}
      style={{ color: "var(--text-secondary)" }}
      aria-label={label}
      title={label}
    >
      {isDark ? <SunIcon className={iconClassName} aria-hidden /> : <MoonIcon className={iconClassName} aria-hidden />}
    </button>
  );
}
