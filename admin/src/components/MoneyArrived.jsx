import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { exactTzs } from "@shared/settlement.js";

const today = () => new Date().toLocaleDateString("en-CA");

/** Amount, bank reference and day, as they stand in the bank. Shared by goods, shipping, and money that went back. */
export function BankFields({ id, value, onChange, amountLabel, children }) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value });
  return (
    <>
      <div>
        <label htmlFor={`${id}-amount`} className="admin-label">{amountLabel}</label>
        <input id={`${id}-amount`} value={value.amount} onChange={set("amount")} inputMode="numeric" required autoFocus autoComplete="off" className="admin-input w-full" />
        {children}
      </div>
      <div>
        <label htmlFor={`${id}-reference`} className="admin-label">Bank reference of this transfer</label>
        <input id={`${id}-reference`} value={value.reference} onChange={set("reference")} required minLength={4} maxLength={120} autoComplete="off" className="admin-input w-full" />
        <p className="mt-1 text-sm text-zinc-500">The number the bank gave it, not the order number. Each transfer counts once.</p>
      </div>
      <div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={value.whole !== null} onChange={(e) => onChange({ ...value, whole: e.target.checked ? "" : null })} /> This transfer is for more than one order</label>
        {value.whole === null ? null : (
          <>
            <label htmlFor={`${id}-whole`} className="admin-label mt-3">The whole transfer in the bank (TZS)</label>
            <input id={`${id}-whole`} value={value.whole} onChange={set("whole")} inputMode="numeric" required autoComplete="off" className="admin-input w-full" />
            <p className="mt-1 text-sm text-zinc-500">Above, write only the part for this order. All parts together are never more than this.</p>
          </>
        )}
      </div>
      <div>
        <label htmlFor={`${id}-day`} className="admin-label">Day in the bank</label>
        <input id={`${id}-day`} type="date" value={value.day} max={today()} onChange={set("day")} required className="admin-input w-full" />
      </div>
    </>
  );
}

export const emptyMoney = () => ({ amount: "", reference: "", day: today(), whole: null });
export const wholeAmount = (text) => Number(String(text).replace(/[,\s]/g, ""));
export const bankBody = (money) => ({ received_tzs: wholeAmount(money.amount), bank_reference: money.reference.trim(), received_on: money.day, ...(money.whole === null ? {} : { transfer_tzs: wholeAmount(money.whole) }) });

/** Staff found money for the goods in the bank. Only this makes an order paid. `missing` is what is still to come. */
export default function MoneyArrived({ order, missing, onSaved, onClose }) {
  const [money, setMoney] = React.useState(emptyMoney);
  /** Less than the order costs: "wait" for the rest, or "enough". */
  const [less, setLess] = React.useState("wait");
  const [why, setWhy] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const came = wholeAmount(money.amount);
  const valid = Number.isInteger(came) && came > 0;
  const left = valid ? missing - came : 0;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/api/v1/admin/recordOrderMoney/${order.id}`, { ...bankBody(money), ...(left > 0 && less === "enough" ? { short_reason: why.trim() } : {}) });
      if (data.stock_short) toast.error("Paid, but there are not enough pieces. See the note on this page.");
      else toast.success(data.message);
      onSaved();
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save"));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void save(e)} className="max-w-md space-y-4" aria-label="Money that arrived">
      <BankFields id="money" value={money} onChange={setMoney} amountLabel="How much arrived in your bank? (TZS)">
        {valid && left < 0 ? <p className="mt-1 text-sm" role="status">{exactTzs(-left)} too much. Send it back to the customer, then write it down here.</p> : null}
        {valid && left === 0 ? <p className="mt-1 text-sm" role="status">This is the full amount.</p> : null}
      </BankFields>
      {left > 0 ? (
        <fieldset className="space-y-2">
          <legend className="admin-label">{exactTzs(left)} is missing</legend>
          {[["wait", "Wait for the rest. The customer gets an email."], ["enough", "It is enough. The order is paid."]].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2"><input type="radio" name="less-money" value={value} checked={less === value} onChange={() => setLess(value)} /> {label}</label>
          ))}
          {less === "enough" ? <input value={why} onChange={(e) => setWhy(e.target.value)} required minLength={5} maxLength={300} aria-label="Why less is enough" placeholder="Why? For example: a bank on the way kept a fee" className="admin-input w-full" /> : null}
        </fieldset>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !valid || money.reference.trim().length < 4} className="admin-btn-primary flex-1 sm:flex-none">{busy ? "Saving…" : "Save"}</button>
        {onClose ? <button type="button" onClick={onClose} disabled={busy} className="admin-btn-outline">Not now</button> : null}
      </div>
    </form>
  );
}

const day = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** Every transfer of this order, and the way to write down that extra money went back. */
export function BankLines({ order, lines, backTzs, canEdit, onChanged }) {
  const [money, setMoney] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/api/v1/admin/recordOrderMoneyBack/${order.id}`, bankBody(money));
      toast.success("Written down");
      setMoney(null);
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save"));
    } finally {
      setBusy(false);
    }
  };
  if (!lines.length) return null;

  return (
    <div className="mt-5">
      <h3 className="mb-2 font-semibold">In the bank</h3>
      <ul className="space-y-2 text-sm">
        {lines.map((line) => (
          <li key={line.id} className={line.voided_at ? "text-zinc-500" : ""}>
            <span className={`flex justify-between gap-4 ${line.voided_at ? "line-through" : "font-medium"}`}><span>{line.amount_tzs < 0 ? "Given back" : line.purpose === "shipping" ? "Shipping" : "Goods"}</span><span className="whitespace-nowrap">{line.amount_tzs < 0 ? "−" : ""}{exactTzs(Math.abs(line.amount_tzs))}</span></span>
            <span className="block break-words text-zinc-500">{line.reference}, {day(line.moved_on)}{line.by_name ? `, ${line.by_name}` : ""}{line.voided_at ? ". Taken back" : ""}</span>
            {line.transfer_tzs > Math.abs(line.amount_tzs) && !line.voided_at ? <span className="block text-zinc-500">Part of a transfer of {exactTzs(line.transfer_tzs)}{line.transfer_tzs > line.used_tzs ? `. ${exactTzs(line.transfer_tzs - line.used_tzs)} of it belongs to no order yet` : ""}</span> : null}
            {line.note && line.note !== "Refund" ? <span className="block break-words text-zinc-500">Less is enough: {line.note}</span> : null}
          </li>
        ))}
      </ul>
      {backTzs > 0 ? (
        <div className="admin-notice mt-3" role="status">
          <p className="min-w-0 flex-1">{exactTzs(backTzs)} must go back to the customer.</p>
          {canEdit && !money ? <button type="button" onClick={() => setMoney(emptyMoney())} className="admin-btn-outline">I sent it back</button> : null}
        </div>
      ) : null}
      {money ? (
        <form onSubmit={(e) => void save(e)} className="mt-3 space-y-3">
          <p className="text-sm"><strong>This does not send money.</strong> First send it from your bank.</p>
          <BankFields id="back" value={money} onChange={setMoney} amountLabel="How much did you send back? (TZS)" />
          <button type="submit" disabled={busy || !(wholeAmount(money.amount) > 0)} className="admin-btn-primary w-full">{busy ? "Saving…" : "The money is sent, save"}</button>
          <button type="button" onClick={() => setMoney(null)} disabled={busy} className="admin-btn-outline w-full">Not now</button>
        </form>
      ) : null}
    </div>
  );
}
