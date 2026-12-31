import FieldError from "@/components/shop/FieldError.jsx";
import { AGENT_FIELDS } from "@shared/shipping.js";

/** The customer's own agent in China. `errors` are keyed like the server's answer. */
export default function AgentFields({ form, onChange, errors }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {AGENT_FIELDS.map((f) => (
        <div key={f.key} className={f.key === "agent_address" ? "sm:col-span-2" : ""}>
          <label htmlFor={f.key} className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>{f.label}{f.optional ? "" : " *"}</label>
          <input id={f.key} value={form[f.key]} onChange={(e) => onChange(f, e.target.value)} required={!f.optional} type={f.phone ? "tel" : "text"} autoComplete="off" className="store-input" style={errors[f.error] ? { borderColor: "#dc2626" } : undefined} aria-invalid={errors[f.error] ? true : undefined} aria-describedby={errors[f.error] ? `${f.error}-error` : undefined} />
          <FieldError name={f.error} errors={errors} />
          {f.hint ? <p className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>{f.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}
