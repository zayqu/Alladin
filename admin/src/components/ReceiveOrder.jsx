import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";

/** What of a supplier's order really arrived. The status of the order follows from this count. */
export default function ReceiveOrder({ order, items, canEdit, onChanged }) {
  const [came, setCame] = React.useState({});
  const [toShop, setToShop] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const open = ["ordered", "partial"].includes(order.status);
  const lines = items.map((item) => ({ id: item.id, before: Number(item.quantity_received), arrived: Number(came[item.id] || 0) }));
  const total = lines.reduce((n, line) => n + line.arrived, 0);

  const send = async (path, body, done) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/api/v1/admin/${path}/${order.id}`, body);
      toast.success(data.message ?? done);
      setCame({});
      setToShop(null);
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setBusy(false);
    }
  };
  const save = (e) => {
    e.preventDefault();
    void send("receivePurchaseOrder", { lines, add_to_stock: toShop });
  };
  const end = async () => {
    const some = order.status === "partial";
    const ok = await confirm({ title: some ? "Will nothing more arrive?" : "Cancel this order?", message: some ? "What arrived stays counted. The rest is no longer expected." : "Tell the supplier too. This page does not send anything.", confirmLabel: some ? "Nothing more comes" : "Cancel the order", variant: "warning" });
    if (ok) await send("endPurchaseOrder", {});
  };

  return (
    <form onSubmit={save} className="admin-card space-y-4 p-5">
      <h2 className="admin-section-title">What arrived</h2>
      <ul>
        {items.map((item, n) => {
          const left = item.quantity_ordered - item.quantity_received;
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
              <span className="min-w-0 flex-1 basis-48">
                <span className="block font-medium">{item.product_name}</span>
                <span className="block text-sm text-zinc-500">{item.quantity_received} of {item.quantity_ordered} arrived</span>
              </span>
              {open && canEdit && left > 0 ? (
                <label className="flex items-center gap-2 text-sm">
                  Now
                  <input type="number" min={0} max={left} step={1} value={came[item.id] ?? ""} onChange={(e) => setCame({ ...came, [item.id]: e.target.value })} placeholder="0" aria-label={`Pieces of ${item.product_name} that arrived now`} className="admin-input w-24" />
                </label>
              ) : null}
            </li>
          );
        })}
      </ul>
      {open && canEdit ? (
        <>
          <fieldset className="space-y-2">
            <legend className="admin-label">Can customers buy these pieces?</legend>
            {[[true, "Yes, add them to the stock of the shop"], [false, "No, only count them here"]].map(([value, label]) => (
              <label key={label} className="flex items-center gap-2"><input type="radio" name="to-shop" required checked={toShop === value} onChange={() => setToShop(value)} /> {label}</label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || total < 1 || toShop === null} className="admin-btn-primary">{busy ? "Saving…" : total > 0 ? `Save ${total} ${total === 1 ? "piece" : "pieces"}` : "Save"}</button>
            <button type="button" onClick={() => void end()} disabled={busy} className="admin-btn-outline">{order.status === "partial" ? "Nothing more comes" : "Cancel the order"}</button>
          </div>
        </>
      ) : null}
    </form>
  );
}
