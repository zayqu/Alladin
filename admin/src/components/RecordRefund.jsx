import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { exactTzs } from "@shared/settlement.js";

const SENT_FROM = { paypal: "in PayPal", azampay: "in AzamPay" };

/** The place where a refund for this kind of payment is really made. */
const refundPlace = (paymentMethod) => SENT_FROM[paymentMethod] ?? "from your bank";

/** Writes down a refund that was already made. It says clearly that it sends no money. */
export default function RecordRefund({ url, paymentMethod, method = "post", body = {}, amountTzs, shippingTzs = 0, onRecorded }) {
  const [open, setOpen] = React.useState(false);
  const [reference, setReference] = React.useState("");
  /** Shipping money that was paid apart: "returned" too, or "kept" and why. */
  const [shipping, setShipping] = React.useState("");
  const [why, setWhy] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api[method](url, { ...body, refund_reference: reference.trim(), ...(shippingTzs > 0 ? { shipping_refund: shipping, shipping_refund_note: why.trim() || undefined } : {}) });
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
      <p className="text-sm"><strong>This does not send money.</strong> First give {exactTzs(Number(amountTzs) + (shipping === "returned" ? Number(shippingTzs) : 0))} back {refundPlace(paymentMethod)}. Then write its reference here.</p>
      {shippingTzs > 0 ? (
        <fieldset className="space-y-2">
          <legend className="admin-label">The customer also paid {exactTzs(shippingTzs)} for shipping</legend>
          {[["returned", "I give the shipping money back too"], ["kept", "I keep the shipping money"]].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2"><input type="radio" name="shipping-refund" value={value} checked={shipping === value} onChange={() => setShipping(value)} required /> {label}</label>
          ))}
          {shipping === "kept" ? <input value={why} onChange={(e) => setWhy(e.target.value)} required minLength={5} maxLength={300} aria-label="Why the shipping money is kept" placeholder="Why? For example: the goods were already shipped" className="admin-input w-full" /> : null}
        </fieldset>
      ) : null}
      <div>
        <label htmlFor="refund-reference" className="admin-label">Refund reference</label>
        <input id="refund-reference" value={reference} onChange={(e) => setReference(e.target.value)} required minLength={4} maxLength={120} className="admin-input w-full" />
      </div>
      <button type="submit" disabled={saving || reference.trim().length < 4 || (shippingTzs > 0 && !shipping)} className="admin-btn-primary w-full">{saving ? "Saving…" : "The money is sent, save"}</button>
      <button type="button" onClick={() => setOpen(false)} disabled={saving} className="admin-btn-outline w-full">Not now</button>
    </form>
  );
}
