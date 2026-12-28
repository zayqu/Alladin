import React from "react";
import { typedPieces } from "@shared/quantity.js";

/**
 * Minus, a number that can be typed, plus. A typed number counts when the field is left or Enter is pressed.
 * What is no whole number changes nothing, and the page is told (`onProblem`), so a buy button pressed right after can wait.
 */
export default function QuantityStepper({ value, min = 1, max = Infinity, onChange, onProblem, label = "Quantity" }) {
  const [draft, setDraft] = React.useState(null);
  const [problem, setProblem] = React.useState("");
  const id = React.useId();
  const say = (text) => {
    setProblem(text);
    onProblem?.(text);
  };
  const step = (next) => {
    say("");
    onChange(Math.min(max, Math.max(min, next)));
  };
  const commit = () => {
    if (draft !== null && draft.trim() !== "") {
      const typed = typedPieces(draft, { value: Number(value), min, max });
      if (typed.value !== Number(value)) onChange(typed.value);
      say(typed.problem);
    }
    setDraft(null);
  };
  const button = "h-12 w-12 text-xl leading-none disabled:opacity-30";
  return (
    <div>
      <div role="group" aria-label={label} className="inline-flex border" style={{ borderColor: "var(--border-strong)", borderRadius: "var(--radius-sm)", background: "var(--bg-elevated)", color: "var(--text-primary)" }}>
        <button type="button" className={button} aria-label={`Fewer, ${label}`} disabled={value <= min} onClick={() => step(Number(value) - 1)}>−</button>
        <input
          inputMode="numeric"
          aria-label={label}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? id : undefined}
          value={draft ?? value}
          maxLength={12}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-12 w-16 border-x bg-transparent text-center text-base font-semibold"
          style={{ borderColor: "var(--border)" }}
        />
        <button type="button" className={button} aria-label={`More, ${label}`} disabled={value >= max} onClick={() => step(Number(value) + 1)}>+</button>
      </div>
      <p id={id} role="alert" className={problem ? "mt-1.5 max-w-52 text-sm text-red-600 dark:text-red-400" : "sr-only"}>{problem}</p>
    </div>
  );
}
