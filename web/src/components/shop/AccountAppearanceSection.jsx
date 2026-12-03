import { useThemePreferences } from "@/hooks/useThemePreferences.js";
import { APPEARANCE, getAppearanceHint } from "@shared/storefrontLabels.js";

function ThemeChip({ label, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-bold px-3.5 py-2.5 rounded-md border transition-colors"
      style={{
        borderColor: selected ? "var(--brand-primary)" : "var(--border-subtle)",
        backgroundColor: selected ? "color-mix(in srgb, var(--brand-primary) 12%, transparent)" : "var(--surface-elevated)",
        color: selected ? "var(--brand-primary)" : "var(--text-primary)",
      }}
    >
      {label}
    </button>
  );
}

export default function AccountAppearanceSection({ className = "" }) {
  const { mode, isDark, setMode } = useThemePreferences();

  return (
    <section className={className}>
      <h2
        className="text-xs font-bold tracking-wide mb-2.5"
        style={{ color: "var(--text-muted)" }}
      >
        {APPEARANCE.title.toUpperCase()}
      </h2>
      <div className="flex flex-wrap gap-2.5">
        <ThemeChip
          label={APPEARANCE.system}
          selected={mode === "system"}
          onClick={() => setMode("system")}
        />
        <ThemeChip
          label={APPEARANCE.light}
          selected={mode === "light"}
          onClick={() => setMode("light")}
        />
        <ThemeChip
          label={APPEARANCE.dark}
          selected={mode === "dark"}
          onClick={() => setMode("dark")}
        />
      </div>
      <p className="text-xs mt-2.5 leading-relaxed" style={{ color: "var(--text-muted)" }}>
        {getAppearanceHint(mode, isDark)}
      </p>
    </section>
  );
}
