import { useThemePreferences } from "@/hooks/useThemePreferences.js";
import { chooseLanguage } from "@/i18n/language.js";
import { LANGUAGES } from "@shared/i18n/languages.js";
import { language } from "@shared/i18n/translate.js";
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
        color: selected ? "var(--brand-ink)" : "var(--text-primary)",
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
      <label htmlFor="account-language" className="mb-2.5 block text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>Language</label>
      <select id="account-language" value={language()} onChange={(event) => chooseLanguage(event.target.value)} className="store-select mb-6 w-full max-w-sm">
        {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
      </select>
      <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>{APPEARANCE.title}</h2>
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
