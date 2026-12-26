import React from "react";
import api from "@/api/http.js";
import { useToast } from "@/hooks/toast.js";
import { CANCEL_ORDER } from "@shared/storefrontLabels.js";

/** Lets the customer cancel an order that is not paid yet, after asking once. */
export default function CancelOrder({ orderId, onCancelled }) {
  const { showToast } = useToast();
  const [asking, setAsking] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post(`/api/v1/orders/${orderId}/cancel`);
      showToast(CANCEL_ORDER.done);
    } catch (err) {
      const msg = err?.response?.data?.error;
      showToast(typeof msg === "string" ? msg : CANCEL_ORDER.error, "error");
      setBusy(false);
    }
    onCancelled();
  };

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="mt-3 min-h-11 w-full text-sm font-semibold text-red-700 dark:text-red-400">
        {CANCEL_ORDER.action}
      </button>
    );
  }

  return (
    <div className="mt-4 space-y-3 border-t pt-4" style={{ borderColor: "var(--border)" }} role="alert">
      <p className="text-sm">{CANCEL_ORDER.question}</p>
      <button type="button" onClick={() => void cancel()} disabled={busy} className="btn-outline w-full !text-red-700 disabled:opacity-50 dark:!text-red-400">
        {busy ? "Cancelling…" : CANCEL_ORDER.confirm}
      </button>
      <button type="button" onClick={() => setAsking(false)} disabled={busy} className="btn-soft w-full">{CANCEL_ORDER.keep}</button>
    </div>
  );
}
