import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { exactTzs } from "@shared/settlement.js";
import { OWN_AGENT, agentLines, isExpress } from "@shared/shipping.js";

const day = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** Who ships this order, and the shipping price: send it, see the answer, mark it paid. */
export default function ShippingPrice({ order, quote, canEdit, onChanged, bare = false, cost = null }) {
  const [writing, setWriting] = React.useState(false);
  const [amount, setAmount] = React.useState("");
  const [note, setNote] = React.useState("");
  const [days, setDays] = React.useState("7");
  const [arrived, setArrived] = React.useState(null);
  const [busy, setBusy] = React.useState(false);

  const post = async (path, body, done) => {
    setBusy(true);
    try {
      await api.post(`/api/v1/admin/${path}/${order.id}`, body);
      toast.success(done);
      setWriting(false);
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setBusy(false);
    }
  };

  const number = Number(amount.replace(/[,\s]/g, ""));
  const valid = Number.isInteger(number) && number > 0;
  const send = async (e) => {
    e.preventDefault();
    const ok = await confirm({ title: `Send ${exactTzs(number)}?`, message: "The customer sees this shipping price in their order and gets an email.", confirmLabel: "Send price", variant: "neutral" });
    if (ok) await post("sendShippingQuote", { amount_tzs: number, note: note.trim() || undefined, days: Number(days) }, "Shipping price sent");
  };
  const came = Number((arrived?.amount ?? "").replace(/[,\s]/g, ""));
  const missing = quote ? Math.ceil(Number(quote.amount_tzs)) - came : 0;
  const paid = async (e) => {
    e.preventDefault();
    await post("markShippingPaid", { quote_id: quote.id, received_tzs: came, bank_reference: arrived.reference.trim() || undefined }, "Shipping marked as paid");
  };
  const withdraw = async () => {
    const ok = await confirm({ title: "Take this price back?", message: "The customer can no longer accept or pay it. You can send another one.", confirmLabel: "Take it back", variant: "danger" });
    if (ok) await post("withdrawShippingQuote", { quote_id: quote.id }, "Price taken back");
  };

  if (order.shipping_by === OWN_AGENT) {
    return (
      <section className="admin-card p-5">
        <h2 className="admin-section-title mb-2">Shipping: the customer’s own agent</h2>
        {agentLines(order).map((line, i) => <p key={line} className={i ? "text-zinc-500" : "font-medium"}>{line}</p>)}
        <p className="mt-2 text-sm text-zinc-500">Bring the goods to this agent in China. Write the shipping mark on every carton. No shipping price is needed.</p>
      </section>
    );
  }

  const open = ["offered", "accepted"].includes(quote?.status);
  const canSend = canEdit && order.payment_status === "paid" && order.order_status !== "cancelled" && quote?.status !== "paid" && !open && !(Number(order.shipping_fee_tzs) > 0);
  const status = {
    offered: `Sent. The customer can accept until ${quote ? day(quote.valid_until) : ""}.`,
    accepted: `Accepted. Look for this money in your bank with reference ${quote?.reference}. Another reference belongs to another price.`,
    declined: "The customer refused this price. Message them, or send another one.",
    expired: "Nobody answered in time. Send a new price.",
    paid: "Paid. You can ship the order.",
  }[quote?.status];

  return (
    <section className={bare ? "max-w-md space-y-3" : "admin-card space-y-3 p-5"}>
      {bare ? null : <h2 className="admin-section-title">Shipping: Alladin ships it</h2>}
      {isExpress(order) ? <p className="font-semibold">The customer asked for express shipping.</p> : null}
      {quote ? (
        <div>
          <p className="text-lg font-bold">{exactTzs(quote.amount_tzs)}</p>
          {quote.note ? <p>{quote.note}</p> : null}
          <p className="mt-1 text-sm text-zinc-500">{status}</p>
        </div>
      ) : Number(order.shipping_fee_tzs) > 0 ? (
        <p className="text-sm text-zinc-500">{exactTzs(order.shipping_fee_tzs)}, part of the order total.</p>
      ) : (
        <p className="text-sm text-zinc-500">{order.payment_status === "paid" ? "No shipping price sent yet. Pack the order, then send the price." : "Send a shipping price after the products are paid and packed."}</p>
      )}

      {canEdit && open && arrived ? (
        <form onSubmit={(e) => void paid(e)} className="space-y-3">
          <div>
            <label htmlFor="shipping-received" className="admin-label">How much arrived in your bank? (TZS)</label>
            <input id="shipping-received" value={arrived.amount} onChange={(e) => setArrived({ ...arrived, amount: e.target.value })} inputMode="numeric" required autoFocus className="admin-input w-full" />
            {came > 0 && missing > 0 ? <p className="mt-1 text-sm" role="alert">{exactTzs(missing)} is missing. Ask the customer to send the rest first.</p> : null}
            {came > 0 && missing < 0 ? <p className="mt-1 text-sm">{exactTzs(-missing)} too much. Tell the customer what happens with it.</p> : null}
          </div>
          <div>
            <label htmlFor="shipping-bank-reference" className="admin-label">What the bank wrote (optional)</label>
            <input id="shipping-bank-reference" value={arrived.reference} onChange={(e) => setArrived({ ...arrived, reference: e.target.value })} maxLength={120} placeholder={quote.reference} className="admin-input w-full" />
          </div>
          <button type="submit" disabled={busy || !Number.isInteger(came) || came < 1 || missing > 0} className="admin-btn-primary w-full">{busy ? "Saving…" : "The money is there, save"}</button>
          <button type="button" onClick={() => setArrived(null)} disabled={busy} className="admin-btn-outline w-full">Not now</button>
        </form>
      ) : null}
      {canEdit && open && !arrived ? (
        <>
          {quote.status === "accepted" ? <button type="button" onClick={() => setArrived({ amount: "", reference: "" })} disabled={busy} className="admin-btn-primary w-full">Shipping money arrived</button> : null}
          <button type="button" onClick={() => void withdraw()} disabled={busy} className="admin-btn-outline w-full">Take the price back</button>
        </>
      ) : null}
      {canSend && !writing ? <button type="button" onClick={() => setWriting(true)} className="admin-btn-primary w-full">{quote ? "Send a new price" : "Send shipping price"}</button> : null}
      {canSend && writing ? (
        <form onSubmit={(e) => void send(e)} className="space-y-3">
          <div>
            <label htmlFor="shipping-amount" className="admin-label">Shipping price in shillings (TZS)</label>
            <input id="shipping-amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="850,000" required className="admin-input w-full" />
            {valid ? <p className="mt-1 text-sm text-zinc-500">{exactTzs(number)}</p> : null}
            {cost ? <p className={`mt-1 text-sm ${valid && number < cost.amount_tzs ? "font-semibold text-red-600 dark:text-red-400" : "text-zinc-500"}`}>{cost.agent} costs you {exactTzs(cost.amount_tzs)}.{valid ? ` You ${number < cost.amount_tzs ? "lose" : "keep"} ${exactTzs(Math.abs(number - cost.amount_tzs))}.` : ""}</p> : null}
          </div>
          <div>
            <label htmlFor="shipping-note" className="admin-label">Note for the customer (optional)</label>
            <input id="shipping-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={isExpress(order) ? "Express, about 7 days" : "By sea, about 40 days"} className="admin-input w-full" />
          </div>
          <div>
            <label htmlFor="shipping-days" className="admin-label">The price is valid for</label>
            <select id="shipping-days" value={days} onChange={(e) => setDays(e.target.value)} className="admin-input w-full">
              {[["3", "3 days"], ["7", "7 days"], ["14", "14 days"], ["30", "30 days"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={busy || !valid} className="admin-btn-primary w-full">{busy ? "Sending…" : "Send price"}</button>
          <button type="button" onClick={() => setWriting(false)} disabled={busy} className="admin-btn-outline w-full">Not now</button>
        </form>
      ) : null}
    </section>
  );
}
