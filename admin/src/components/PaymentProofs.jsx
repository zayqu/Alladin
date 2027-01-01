import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import MoneyArrived from "@/components/MoneyArrived.jsx";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { serverDate } from "@shared/serverTime.js";
import { exactTzs } from "@shared/settlement.js";

const STATES = { sent: "Waiting for your answer", confirmed: "Money arrived", rejected: "Not received", replaced: "The customer sent a newer one" };

/** The receipt is private: it is read with your own sign-in, never through an open address. */
function ProofFile({ proof }) {
  const [url, setUrl] = React.useState("");
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let address = "";
    let active = true;
    api.get(`/api/v1/admin/getPaymentProofFile/${proof.id}`, { responseType: "blob" })
      .then(({ data }) => {
        if (!active) return;
        address = URL.createObjectURL(data);
        setUrl(address);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (address) URL.revokeObjectURL(address);
    };
  }, [proof.id]);

  if (failed) return <p className="text-sm text-red-600 dark:text-red-400">The receipt could not be opened. Load the page again.</p>;
  if (!url) return <p className="text-sm text-zinc-500">Opening the receipt…</p>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block" {...(proof.file === "pdf" ? { download: `receipt-${proof.id}.pdf` } : {})}>
      {proof.file === "pdf" ? <span className="admin-btn-outline">Open the PDF receipt</span> : <img src={url} alt="Receipt from the customer, opens large" className="max-h-96 w-full rounded-lg bg-zinc-100 object-contain dark:bg-zinc-900" />}
    </a>
  );
}

/** What the customer sent as proof of a bank transfer. The money counts once staff writes what really came. */
export default function PaymentProofs({ proofs, order, missing, canEdit, onChanged }) {
  const [asking, setAsking] = React.useState(false);
  const [found, setFound] = React.useState(false);
  const [answer, setAnswer] = React.useState("");
  const [sending, setSending] = React.useState(false);
  if (proofs.length === 0) return null;

  const reject = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post(`/api/v1/admin/rejectPaymentProof/${proofs[0].id}`, { answer });
      toast.success(data.message);
      setAsking(false);
      setAnswer("");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not send your answer"));
    } finally {
      setSending(false);
      onChanged();
    }
  };

  return (
    <section className="admin-card p-5">
      <h2 className="admin-section-title">Payment receipt from the customer</h2>
      {proofs[0].status === "sent" ? <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">A receipt can be faked. First look in your bank account for <strong>{exactTzs(missing)}</strong> with reference <strong>{order.order_number}</strong>.</p> : null}
      <ul>
        {proofs.map((proof, n) => (
          <li key={proof.id} className="space-y-3 py-4" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`admin-badge ${{ sent: "is-wait", confirmed: "is-good", rejected: "is-stop" }[proof.status] ?? ""}`}>{STATES[proof.status]}</span>
              <span className="text-sm text-zinc-500">{serverDate(proof.created_at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            {proof.message ? <p className="whitespace-pre-line break-words">{proof.message}</p> : null}
            {proof.file ? <ProofFile proof={proof} /> : null}
            {proof.answer ? <p className="whitespace-pre-line break-words text-sm text-zinc-500">Your answer: {proof.answer}</p> : null}
            {proof.status === "sent" && canEdit ? (
              found ? <MoneyArrived order={order} missing={missing} onSaved={onChanged} onClose={() => setFound(false)} /> : asking ? (
                <form onSubmit={reject} className="space-y-3">
                  <label className="block">
                    <span className="admin-label">What should the customer know?</span>
                    <textarea required minLength={4} maxLength={500} rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="e.g. The money is not in our account yet. Please ask your bank." className="admin-input w-full" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={sending} className="admin-btn-primary">{sending ? "Sending…" : "Tell the customer"}</button>
                    <button type="button" onClick={() => setAsking(false)} disabled={sending} className="admin-btn-outline">Back</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setFound(true)} className="admin-btn-primary">The money arrived</button>
                  <button type="button" onClick={() => setAsking(true)} className="admin-btn-outline">Not received</button>
                </div>
              )
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
