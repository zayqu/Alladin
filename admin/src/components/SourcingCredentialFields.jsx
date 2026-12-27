import React from "react";
import { HiOutlineLockClosed } from "react-icons/hi2";

/** Only the keys this provider asks for. Saved keys never come back, so a filled field replaces one. */
export default function SourcingCredentialFields({ fields, values, onChange }) {
  if (!fields?.length) return null;
  return (
    <div className="admin-card p-5 space-y-4">
      <h2 className="admin-section-title">
        Provider keys
      </h2>
      {fields.map((field) => (
        <label key={field.key} className="block">
          <span className="admin-label">{field.label}</span>
          <input
            type={field.secret ? "password" : "text"}
            autoComplete={field.secret ? "new-password" : "off"}
            value={values[field.key] ?? ""}
            onChange={(e) => onChange({ ...values, [field.key]: e.target.value })}
            placeholder={field.is_set ? "Saved. Leave empty to keep it" : `Paste your ${field.label}`}
            className="admin-input w-full"
          />
        </label>
      ))}
      <p className="flex gap-2 items-start text-xs text-zinc-500">
        <HiOutlineLockClosed className="w-4 h-4 shrink-0" aria-hidden />
        Keys are encrypted and never shown again.
      </p>
    </div>
  );
}
