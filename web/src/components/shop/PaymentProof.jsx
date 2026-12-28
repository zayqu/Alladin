import React from "react";
import api from "@/api/http.js";
import { smallPhoto } from "@shared/smallPhoto.js";
import { PROOF, proofError, proofForm, proofWaiting } from "@shared/paymentProof.js";

/** The customer sends the bank receipt inside the order, and sees what the shop answered. */
export default function PaymentProof({ order, onSent }) {
  const proof = order.payment_proof;
  const waiting = proofWaiting(order);
  const [open, setOpen] = React.useState(proof?.status === "rejected");
  const [file, setFile] = React.useState(null);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const send = async (event) => {
    event.preventDefault();
    setError("");
    const form = proofForm(file ? await smallPhoto(file) : null, message);
    if (!form) return setError(PROOF.nothing);
    setBusy(true);
    try {
      await api.post(`/api/v1/customer/sendPaymentProof/${order.id}`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90_000 });
      setOpen(false);
      setBusy(false);
      onSent();
    } catch (e) {
      setError(proofError(e));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-left">
      {waiting ? (
        <div role="status" className="space-y-2 p-4" style={{ background: "var(--brand-primary-soft)", borderRadius: "var(--radius-md)" }}>
          <p className="font-semibold">{PROOF.sentTitle}</p>
          <p className="text-sm">{PROOF.sentBody}</p>
          {proof.message ? <p className="whitespace-pre-line break-words text-sm" style={{ color: "var(--text-secondary)" }}>{proof.message}</p> : null}
        </div>
      ) : proof?.status === "rejected" ? (
        <div role="status" className="space-y-2 border p-4" style={{ borderColor: "var(--border-strong)", borderRadius: "var(--radius-md)" }}>
          <p className="font-semibold">{PROOF.rejectedTitle}</p>
          <p className="whitespace-pre-line break-words text-sm">{proof.answer}</p>
        </div>
      ) : null}

      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={waiting ? "btn-soft w-full" : "btn-primary w-full"}>{waiting ? PROOF.again : PROOF.start}</button>
      ) : (
        <form onSubmit={send} className="space-y-4 text-sm">
          <div>
            <p className="text-base font-semibold">{PROOF.title}</p>
            <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{PROOF.body}</p>
          </div>
          <label className="block">
            <span className="mb-1.5 block font-medium">{PROOF.photo}</span>
            <input type="file" accept="image/*,application/pdf" onChange={(e) => { setFile(e.target.files[0] ?? null); setError(""); }} className="store-input file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-inherit" />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-medium">{PROOF.message}</span>
            <textarea rows={3} maxLength={1000} value={message} onChange={(e) => { setMessage(e.target.value); setError(""); }} placeholder={PROOF.messageHint} className="store-input" />
          </label>
          {error ? <p role="alert" className="text-red-600 dark:text-red-400">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-primary flex-1 disabled:opacity-50">{busy ? PROOF.sending : PROOF.send}</button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn-outline">{PROOF.cancel}</button>
          </div>
        </form>
      )}
    </div>
  );
}
