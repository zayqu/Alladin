import React from "react";
import toast from "react-hot-toast";
import { CheckIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { OWN_AGENT, agentWords } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { exactTzs } from "@shared/settlement.js";
import MoneyArrived from "@/components/MoneyArrived.jsx";
import AgentPrices from "@/components/AgentPrices.jsx";
import ShippingPrice from "@/components/ShippingPrice.jsx";

/** Which step the order is at now. With the customer's own agent there is no shipping price. */
function stepOf(order, quote) {
  const own = order.shipping_by === OWN_AGENT;
  const names = own ? ["Payment", "Pack", "To the agent", "Handed over"] : ["Payment", "Pack", "Shipping price", "Hand over", "On the way"];
  const shippingPaid = own || Number(order.shipping_fee_tzs) > 0 || quote?.status === "paid";
  const key = order.order_status === "pending_payment" || order.payment_status !== "paid" ? "pay"
    : order.order_status === "awaiting_fulfillment" ? "pack"
    : order.order_status === "processing" ? (shippingPaid ? "leave" : "price")
    : order.order_status === "shipped" ? "way" : "done";
  const at = { pay: 0, pack: 1, price: 2, leave: own ? 2 : 3, way: own ? 3 : 4, done: names.length }[key];
  return { key, own, names, at };
}

function Steps({ names, at }) {
  return (
    <div>
    <ol className="flex gap-1.5" aria-label="Steps of this order">
      {names.map((name, i) => (
        <li key={name} className="min-w-0 flex-1" aria-current={i === at ? "step" : undefined}>
          <span className="block h-1.5 rounded-full" style={{ background: i <= at ? "var(--admin-accent)" : "var(--line)", opacity: i < at ? 0.55 : 1 }} />
          <span className={`mt-1.5 flex items-center gap-1 text-sm max-sm:sr-only ${i === at ? "font-semibold" : "text-zinc-500"}`}>
            {i < at ? <CheckIcon className="h-3.5 w-3.5 shrink-0" aria-label="Done" /> : null}<span className="truncate">{name}</span>
          </span>
        </li>
      ))}
    </ol>
    {at < names.length ? <p className="mt-2 text-sm text-zinc-500 sm:hidden" aria-hidden>Step {at + 1} of {names.length}: {names[at]}</p> : null}
    </div>
  );
}

/** After the goods left: tap the place, and the customer sees it on the route. */
function Places({ order, places, busy, onSave }) {
  const [place, setPlace] = React.useState(order.current_shipping_location_id);
  const [note, setNote] = React.useState("");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Place">
        {places.map((p) => (
          <button key={p.id} type="button" onClick={() => setPlace(p.id)} aria-pressed={place === p.id} className="admin-btn-outline" style={place === p.id ? { borderColor: "var(--admin-accent)", boxShadow: "inset 0 0 0 1px var(--admin-accent)" } : undefined}>{p.name}</button>
        ))}
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="Note for the customer" placeholder="Note for the customer, if you like" className="admin-input w-full" />
      <button type="button" disabled={busy || !place || (place === order.current_shipping_location_id && !note.trim())} onClick={() => onSave(place, note.trim())} className="admin-btn-primary w-full sm:w-auto">Tell the customer</button>
    </div>
  );
}

/** The one thing to do now. Everything else about the order is below, folded away. */
export default function OrderStep({ order, quote, agentJobs = [], places, hasProof, proofSent, dispatchProblem, busy, canEdit, canPrice, money, waitsForGoods, onTakeStock, onChanged }) {
  const [saving, setSaving] = React.useState(false);
  const [found, setFound] = React.useState(false);
  const { key, own, names, at } = stepOf(order, quote);
  const agent = agentWords(order).replace("your", "the");
  /** The shipping agent who works for us on this order. */
  const chosen = agentJobs.find((job) => ["chosen", "collect", "way", "done"].includes(job.step));

  const save = async (request, done) => {
    setSaving(true);
    try {
      await request();
      toast.success(done);
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setSaving(false);
    }
  };
  const move = async (status, question, done) => {
    if (question && !(await confirm({ ...question, variant: "warning" }))) return;
    await save(() => api.put(`/api/v1/admin/updateOrderStatus/${order.id}`, { order_status: status }), done);
  };
  const tell = (place, note) => save(() => api.post(`/api/v1/admin/updateOrderShipment/${order.id}`, { shipping_location_id: place, note: note || undefined }), "The customer sees it now");

  const button = (label, onClick, look = "admin-btn-primary") => (canEdit ? <button type="button" disabled={busy || saving} onClick={() => void onClick()} className={`${look} w-full sm:w-auto`}>{busy || saving ? "Saving…" : label}</button> : null);
  const kept = order.reserved_until ? (serverDate(order.reserved_until) < new Date() ? "The pieces are no longer kept for this customer." : `The pieces are kept until ${serverDate(order.reserved_until).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`) : "";

  let title, text, action;
  let waiting = false;
  if (order.order_status === "cancelled" || order.payment_status === "refunded" || order.order_status === "refunded") {
    return null;
  } else if (order.stock_short) {
    title = "Get more pieces";
    text = "This order is paid, but the pieces were sold to someone else before the money came. Raise the stock of the product, then press the button. Or talk to the customer about a refund.";
    action = button("Take the pieces now", onTakeStock);
  } else if (key === "pay") {
    waiting = !proofSent;
    title = proofSent ? "Check the payment" : money?.received > 0 ? "Wait for the rest of the money" : "Wait for the money";
    text = order.payment_method === "manual_transfer"
      ? <>{money?.received > 0 ? `${exactTzs(money.received)} arrived. ` : ""}Look in your bank account for <strong>{exactTzs(money?.missing ?? order.total_tzs)}</strong> with reference <strong>{order.order_number}</strong>. Send nothing before the money is there. {kept}</>
      : `Not paid yet. Send nothing until this order is paid. ${kept}`;
    // With a receipt, the answer is given next to it.
    action = proofSent || order.payment_method !== "manual_transfer" ? null
      : found ? <MoneyArrived order={order} missing={money?.missing ?? Math.ceil(Number(order.total_tzs))} onSaved={onChanged} onClose={() => setFound(false)} />
      : button("The money arrived", () => setFound(true));
  } else if (waitsForGoods && key !== "way" && key !== "done") {
    title = "Wait for the goods";
    text = "These goods are made or bought for this customer, so they are not in your stock. Press the button when all pieces are here and you have looked at them.";
    action = button("All pieces are here and good", async () => {
      if (!(await confirm({ title: "Did you count and look at all pieces?", message: "After this the order can be packed and shipped.", confirmLabel: "Yes, all are here and good", variant: "warning" }))) return;
      await save(() => api.post(`/api/v1/admin/confirmOrderGoods/${order.id}`, { all_here: true }), "Saved. You can pack the order now");
    });
  } else if (key === "pack") {
    title = "Pack the goods";
    text = "The customer has paid. Press the button when you start, and the customer sees that you pack the order.";
    action = button("Start packing", () => move("processing", null, "The customer sees that you pack the order"));
  } else if (key === "price") {
    title = { offered: "Wait for the customer’s answer", accepted: "Wait for the shipping money" }[quote?.status] ?? "Send the shipping price";
    waiting = ["offered", "accepted"].includes(quote?.status);
    text = null;
    action = (
      <div className="space-y-6">
        {["accepted"].includes(quote?.status) ? null : <AgentPrices key={agentJobs.map((j) => j.step).join()} order={order} jobs={agentJobs} canEdit={canPrice} onChanged={onChanged} />}
        <ShippingPrice key={`${quote?.id}-${quote?.status}`} bare order={order} quote={quote} cost={chosen} canEdit={canPrice} onChanged={onChanged} />
      </div>
    );
  } else if (key === "leave") {
    title = own ? `Bring the goods to ${agent}` : "Hand the goods over";
    text = dispatchProblem ?? (own ? `${[order.agent_phone, order.shipping_address_line1, order.shipping_city].filter(Boolean).join(", ")}.${order.agent_mark ? ` Write ${order.agent_mark} on every carton.` : ""}` : chosen ? `Shipping is paid. ${chosen.agent} got an email and collects the goods. They press the button themselves; you can also press it here.` : "Shipping is paid. Press the button when the goods have left you.");
    action = dispatchProblem ? null : button("The goods have left", () => move("shipped", { title: "Have the goods left?", message: "The customer sees that the order is on the way.", confirmLabel: "Yes, they left" }, "The customer sees that the order is on the way"));
  } else if (key === "way") {
    title = own ? `Did ${agent} get the goods?` : "Where are the goods now?";
    text = own ? (hasProof ? "Proof is saved in this order. Press the button when the agent has everything." : "First save photos of the cartons and the agent’s signed receipt below. Then press the button.") : `${chosen ? `${chosen.agent} has the goods and reports the way. ` : ""}Tap the place. The customer sees it on the route.`;
    const arrived = button(own ? "The agent has them" : "The customer has them", () => move("delivered", { title: own ? "Does the agent have the goods?" : "Does the customer have the goods?", message: own && !hasProof ? "No photo or signed receipt is saved in this order yet. Without it you cannot show later that the agent got the goods. This finishes the order." : "This finishes the order.", confirmLabel: "Yes, finish the order" }, "The order is finished"), own ? undefined : "admin-btn-outline");
    action = own ? arrived : (
      <>
        {canEdit ? <Places key={order.current_shipping_location_id} order={order} places={places} busy={saving} onSave={(...a) => void tell(...a)} /> : null}
        <div className="flex flex-wrap items-center gap-3 pt-4" style={{ borderTop: "1px solid var(--line)" }}><span className="flex-1">Arrived?</span>{arrived}</div>
      </>
    );
  } else {
    title = "This order is finished";
    text = own ? `You handed the goods to ${agent}.` : "The customer has the goods.";
  }

  return (
    <section className="admin-card space-y-5 p-5 md:p-6" aria-label="What to do now">
      <Steps names={names} at={at} />
      <div className="space-y-4">
        <div>
          {key === "done" ? null : <p className="text-sm font-semibold" style={{ color: "var(--gold-ink)" }}>{waiting ? "Waiting" : "Do this now"}</p>}
          <h2 className="text-xl font-bold">{title}</h2>
          {text ? <p className="mt-1 max-w-prose text-zinc-600 dark:text-zinc-300">{text}</p> : null}
        </div>
        {action}
      </div>
    </section>
  );
}
