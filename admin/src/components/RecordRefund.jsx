import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { exactTzs } from "@shared/settlement.js";

const SENT_FROM = { paypal: "in PayPal", azampay: "in AzamPay" };

/** The place where a refund for this kind of payment is really made. */
const refundPlace = (paymentMethod) => SENT_FROM[paymentMethod] ?? "from your bank";

/** Writes down a refund that was already made. It says clearly that it sends no money. */
export default function RecordRefund({ url, paymentMethod, method = "post", body = {}, amountTzs, onRecorded }) {
  const [open, setOpen] = React.useState(false);
  const [reference, setReference] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api[method](url, { ...body, refund_reference: reference.trim() });
      toast.success("Refund written down");
      onRecorded();
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save the refund"));
      setSaving(false);
    }
  };

  if (!open) return <button type="button" onClick={() => setOpen(true)} className="admin-btn-outline w-full">Record a refund</button>;

  return (
    <form onSubmit={save} className="space-y-3">
      <p className="text-sm"><strong>This does not send money.</strong> First give {exactTzs(amountTzs)} back {refundPlace(paymentMethod)}. Then write its reference here.</p>
      <div>
        <label htmlFor="refund-reference" className="admin-label">Refund reference</label>
        <input id="refund-reference" value={reference} onChange={(e) => setReference(e.target.value)} required minLength={4} maxLength={120} className="admin-input w-full" />
      </div>
      <button type="submit" disabled={saving || reference.trim().length < 4} className="admin-btn-primary w-full">{saving ? "Saving…" : "The money is sent, save"}</button>
      <button type="button" onClick={() => setOpen(false)} disabled={saving} className="admin-btn-outline w-full">Not now</button>
    </form>
  );
}
