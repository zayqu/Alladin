import React from "react";
import api from "@/api/http.js";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { canReportProblem, PROBLEM_REASONS, problemItems, problemStatusLabel } from "@shared/orderProblems.js";

/** Report damaged, missing or wrong items, and see what the shop answered. */
export default function OrderProblems({ order, items, problems, onReported }) {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ order_item_id: items[0]?.id ?? "", reason: "", quantity: 1, details: "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const item = items.find((i) => String(i.id) === String(form.order_item_id));
  const choices = problemItems(items);
  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  if (!canReportProblem(order) && problems.length === 0) return null;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/api/v1/customer/reportProblem/${order.id}`, {
        ...form,
        order_item_id: Number(form.order_item_id),
        quantity: Number(form.quantity),
      });
      onReported(data.problems ?? []);
      setOpen(false);
      setForm((f) => ({ ...f, reason: "", quantity: 1, details: "" }));
    } catch (e) {
      setError(e?.response?.data?.error ?? e?.response?.data?.message ?? "Could not send. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <StorePanel title="Problem with this order?">
      {problems.map((p) => (
        <div key={p.id} className="text-sm">
          <p className="font-semibold" style={{ color: "var(--text-primary)" }}>{choices.find((i) => i.id === p.order_item_id)?.label ?? p.product_name}</p>
          <p className="mt-0.5 break-words" style={{ color: "var(--text-secondary)" }}>{p.reason}</p>
          <p className="mt-1 font-medium" style={{ color: "var(--brand-ink)" }}>{problemStatusLabel(p.status)}</p>
        </div>
      ))}

      {!canReportProblem(order) ? null : !open ? (
        <>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Tell us if something is damaged, missing or wrong.</p>
          <button type="button" onClick={() => setOpen(true)} className="btn-outline w-full">Report a problem</button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-3 text-sm">
          <label className="block">
            <span className="block mb-1.5 font-medium">Item</span>
            <select value={form.order_item_id} onChange={set("order_item_id")} className="store-select w-full">
              {choices.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
          </label>
          {item?.product_image ? <img src={item.product_image} alt={item.product_name} className="h-20 w-20 border bg-white object-contain" style={{ borderRadius: "var(--radius-sm)", borderColor: "var(--border)" }} /> : null}
          <label className="block">
            <span className="block mb-1.5 font-medium">What’s wrong?</span>
            <select value={form.reason} onChange={set("reason")} required className="store-select w-full">
              <option value="" disabled>Choose</option>
              {PROBLEM_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block mb-1.5 font-medium">Pieces affected{item ? ` (you ordered ${item.quantity})` : ""}</span>
            <input type="number" min={1} max={item?.quantity} value={form.quantity} onChange={set("quantity")} required className="store-input" />
          </label>
          <label className="block">
            <span className="block mb-1.5 font-medium">What happened</span>
            <textarea rows={3} minLength={5} maxLength={1500} value={form.details} onChange={set("details")} required className="store-input" />
          </label>
          <p style={{ color: "var(--text-muted)" }}>We check every report before anything is collected or refunded.</p>
          {error ? <p role="alert" className="text-red-600 dark:text-red-400">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary flex-1 disabled:opacity-50">{busy ? "Sending…" : "Send report"}</button>
            <button type="button" onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}
    </StorePanel>
  );
}
