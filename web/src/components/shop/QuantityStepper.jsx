import React from "react";

/** Minus, a number that can be typed, plus. A typed number counts when the field is left or Enter is pressed. */
export default function QuantityStepper({ value, min = 1, max = Infinity, onChange, label = "Quantity" }) {
  const [draft, setDraft] = React.useState(null);
  const commit = () => {
    const typed = Math.round(Number(draft));
    if (draft !== null && draft !== "" && Number.isFinite(typed)) {
      const next = Math.min(max, Math.max(min, typed));
      if (next !== Number(value)) onChange(next);
    }
    setDraft(null);
  };
  const button = "h-12 w-12 text-xl leading-none disabled:opacity-30";
  return (
    <div role="group" aria-label={label} className="inline-flex border" style={{ borderColor: "var(--border-strong)", borderRadius: "var(--radius-sm)", background: "var(--bg-elevated)", color: "var(--text-primary)" }}>
      <button type="button" className={button} aria-label="Fewer" disabled={value <= min} onClick={() => onChange(Math.max(min, Number(value) - 1))}>−</button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-12 w-16 border-x bg-transparent text-center text-base font-semibold"
        style={{ borderColor: "var(--border)" }}
      />
      <button type="button" className={button} aria-label="More" disabled={value >= max} onClick={() => onChange(Math.min(max, Number(value) + 1))}>+</button>
    </div>
  );
}
