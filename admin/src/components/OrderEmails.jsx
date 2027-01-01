import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { serverDate } from "@shared/serverTime.js";

const KINDS = {
  invoice: "Invoice",
  receipt: "Receipt",
  shipping_price: "Shipping price",
  review: "Question for a review, to the customer",
  handover: "Proof of handover",
  agent_asked: "Question for a price, to a shipping agent",
  agent_go: "Goods are ready, to the shipping agent",
  owner_agent: "Price from a shipping agent, to you",
  owner_new: "New order, to you",
  owner_paid: "Paid order, to you",
  shipping_answer: "Shipping answer, to you",
  owner_proof: "Payment receipt, to you",
  proof_rejected: "Payment not received",
  part_paid: "A part of the money is missing",
  message: "Your message",
  owner_message: "Message from the customer, to you",
};
const when = (value) => serverDate(value).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function state(email) {
  switch (email.status) {
    case "sent":
      return `Sent ${when(email.sent_at)} to ${email.sent_to}`;
    case "failed":
      return "Not sent. We tried 5 times.";
    case "no_address":
      return "Not sent. There is no email address.";
    case "skipped":
      return "Not needed any more";
    default:
      if (!email.attempts && serverDate(email.next_try_at) > new Date()) return `Planned for ${when(email.next_try_at)}`;
      return email.attempts > 0 ? "Not sent yet. We try again by ourselves." : "Going out now";
  }
}

/** Every email about this order, whether it left, and a button to send it again. */
export default function OrderEmails({ order, emails, canEdit, onChanged }) {
  const [busy, setBusy] = React.useState("");
  // The email that fits the order now can be sent, also for orders from before emails were written down.
  const fits = order.payment_status === "paid" ? "receipt" : order.order_status === "pending_payment" && order.payment_method === "manual_transfer" ? "invoice" : null;
  const rows = fits && !emails.some((e) => e.kind === fits) ? [...emails, { id: fits, kind: fits, ref: 0, status: "unknown" }] : emails;
  if (rows.length === 0) return <p className="px-5 pb-5 text-zinc-500">No emails yet.</p>;

  const send = async (email) => {
    setBusy(email.id);
    try {
      const { data } = await api.post(`/api/v1/admin/sendOrderEmail/${order.id}`, { kind: email.kind, ref: email.ref });
      toast.success(data.message);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "The email could not be sent"));
    } finally {
      setBusy("");
      onChanged();
    }
  };

  return (
    <section className="px-5 pb-3">
      <ul>
        {rows.map((email, n) => {
          // One that failed can always be tried; the server leaves it out when it no longer fits the order.
          const canSend = canEdit && (email.status === "failed" || email.kind === fits || (["shipping_price", "handover", "review"].includes(email.kind) && email.status !== "skipped"));
          return (
            <li key={email.id} className="space-y-2 py-3" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
              <div>
                <p className="font-medium">{KINDS[email.kind] ?? email.kind}</p>
                <p className="break-words text-sm text-zinc-500">{email.status === "unknown" ? "Not written down for this order" : state(email)}</p>
              </div>
              {canSend ? (
                <button type="button" onClick={() => void send(email)} disabled={busy !== ""} className="admin-btn-outline w-full">{busy === email.id ? "Sending…" : email.status === "sent" ? "Send again" : "Send now"}</button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
