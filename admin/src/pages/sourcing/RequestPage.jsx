import React from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "@/api/http";
import PrivatePhoto from "@/components/PrivatePhoto.jsx";
import { confirm } from "@/hooks/confirm.js";
import { usePermissionStore } from "@/stores/permissionStore.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { QUOTE_STATE, REQUEST_STATE } from "@/utils/requestState.js";
import { smallPhoto } from "@shared/smallPhoto.js";
import { exactTzs } from "@shared/settlement.js";
import { amountLine, changes, neededLine, quoteName, quoteState } from "@shared/requests.js";

const plain = (text) => String(text).replace(/[,\s]/g, "");
const money = (amount, code) => `${code} ${Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

function QuoteForm({ request, quote, currencies, onSent, onCancel }) {
  const [form, setForm] = React.useState(() => ({
    title: quote?.title ?? request.product?.name ?? request.what.slice(0, 191),
    description: quote?.description ?? "",
    quantity: String(quote?.quantity ?? request.quantity),
    unit_price: quote ? String(quote.unit_price) : "",
    currency_code: quote?.currency_code ?? (currencies.some((c) => c.code === "CNY") ? "CNY" : "TZS"),
    production_days: quote?.production_days ? String(quote.production_days) : "",
    days: "7",
    note: quote?.note ?? "",
  }));
  const [photo, setPhoto] = React.useState(null);
  const [linked, setLinked] = React.useState(quote ? Boolean(quote.product_id) : Boolean(request.product));
  const [busy, setBusy] = React.useState(false);
  const set = (name) => ({ id: `quote-${name}`, value: form[name], onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })), className: "admin-input w-full" });

  const price = Number(plain(form.unit_price));
  const quantity = Number(plain(form.quantity));
  const rate = form.currency_code === "TZS" ? 1 : Number(currencies.find((c) => c.code === form.currency_code)?.rate_to_tzs ?? 0);
  const each = Math.round(price * rate);
  const ready = form.title.trim() && Number.isInteger(quantity) && quantity > 0 && each > 0;

  const send = async (e) => {
    e.preventDefault();
    const ok = await confirm({ title: `Send ${exactTzs(each)} for one?`, message: `${exactTzs(each * quantity)} for ${quantity.toLocaleString("en-US")}, before shipping. The price is then fixed in shillings for ${form.days} days, and the customer gets an email.`, confirmLabel: "Send price", variant: "neutral" });
    if (!ok) return;
    setBusy(true);
    try {
      const data = new FormData();
      Object.entries({ ...form, unit_price: price, quantity, quote_id: quote?.id, product_id: linked ? quote?.product_id ?? request.product?.id : undefined })
        .forEach(([name, value]) => { if (value !== undefined && String(value).trim() !== "") data.append(name, String(value).trim()); });
      if (photo) {
        const small = await smallPhoto(photo);
        data.append("photo", small, small.name);
      }
      const answer = await api.post(`/api/v1/admin/sendQuote/${request.id}`, data, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90_000 });
      toast.success("Price sent");
      onSent(answer.data);
    } catch (error) {
      toast.error(formatApiErrorMessage(error, "Could not send the price"));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void send(e)} className="admin-card space-y-4 p-5">
      <h2 className="admin-section-title">{quote ? `New version of ${quote.name}` : "Send a price"}</h2>
      <div><label htmlFor="quote-title" className="admin-label">What you offer</label><input {...set("title")} maxLength={191} required /></div>
      <div><label htmlFor="quote-description" className="admin-label">Colour, size, material (optional)</label><textarea {...set("description")} rows={2} maxLength={500} /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label htmlFor="quote-unit_price" className="admin-label">Price for one</label><input {...set("unit_price")} inputMode="decimal" required /></div>
        <div><label htmlFor="quote-currency_code" className="admin-label">Currency</label><select {...set("currency_code")}>{[...new Set(["TZS", ...currencies.map((c) => c.code)])].map((code) => <option key={code}>{code}</option>)}</select></div>
        <div><label htmlFor="quote-quantity" className="admin-label">Quantity</label><input {...set("quantity")} inputMode="numeric" required /></div>
      </div>
      {ready ? <p className="admin-notice"><span>The customer sees <strong>{exactTzs(each)}</strong> for one, <strong>{exactTzs(each * quantity)}</strong> in total. Is your profit already in this price?</span></p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="quote-production_days" className="admin-label">Ready in how many days after payment (optional)</label><input {...set("production_days")} type="number" min={1} max={365} /></div>
        <div><label htmlFor="quote-days" className="admin-label">The price is valid for</label><select {...set("days")}>{["3", "7", "14", "30"].map((n) => <option key={n} value={n}>{n} days</option>)}</select></div>
      </div>
      <div><label htmlFor="quote-note" className="admin-label">Note for the customer (optional)</label><textarea {...set("note")} rows={2} maxLength={500} /></div>
      <div><label htmlFor="quote-photo" className="admin-label">Photo of what you offer (optional)</label><input id="quote-photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] ?? null)} className="admin-input w-full" /></div>
      {request.product || quote?.product_id ? <label className="flex items-start gap-3"><input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} className="mt-1 h-4 w-4 accent-(--gold)" /><span>This is the product the customer asked about{request.product ? `: ${request.product.name}` : ""}</span></label> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !ready} className="admin-btn-primary">{busy ? "Sending…" : "Send price"}</button>
        {onCancel ? <button type="button" onClick={onCancel} disabled={busy} className="admin-btn-outline">Not now</button> : null}
      </div>
    </form>
  );
}

/** One request: what the customer needs on the left, prices and the form on the right. */
export default function RequestPage() {
  const { id } = useParams();
  const canEdit = usePermissionStore((s) => s.can("src-requests", "edit"));
  const [data, setData] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  /** null, "new", or the quote that gets a new version */
  const [writing, setWriting] = React.useState(null);
  const [reason, setReason] = React.useState(null);
  const load = React.useCallback(() => {
    api.get(`/api/v1/admin/getQuoteRequest/${id}`).then((r) => { setData(r.data); setFailed(false); }).catch(() => setFailed(true));
  }, [id]);
  React.useEffect(load, [load]);

  if (!data) return failed ? <div className="space-y-4 py-16 text-center"><p>The request could not be loaded.</p><button type="button" onClick={load} className="admin-btn-primary">Try again</button></div> : <div className="flex justify-center py-24"><div className="admin-spinner" /></div>;
  const { request, currencies } = data;
  const [label, look] = REQUEST_STATE[request.state];
  const closed = ["closed", "ordered"].includes(request.state);
  const post = async (path, body, done) => {
    try {
      setData((await api.post(`/api/v1/admin/${path}/${id}`, body)).data);
      toast.success(done);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
      load();
    }
  };
  const withdraw = async (quote) => {
    const ok = await confirm({ title: `Take ${quote.name} back?`, message: "The customer can no longer accept it.", confirmLabel: "Take it back", variant: "danger" });
    if (ok) await post("withdrawQuote", { quote_id: quote.id }, "Price taken back");
  };
  const phone = request.customer.phone ? `${request.customer.country_code ?? ""}${request.customer.phone}` : null;

  return (
    <div className="space-y-5">
      <Link to="/sourcing/requests" className="inline-block py-1 font-medium">‹ Price requests</Link>
      <div className="flex flex-wrap items-center gap-3"><h1 className="admin-page-title">{request.number}</h1><span className={`admin-badge ${look}`}>{label}</span></div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-5">
          <section className="admin-card space-y-3 p-5">
            <h2 className="break-words text-lg font-semibold">{request.what}</h2>
            <p>{amountLine(request)}, {request.deliver_country}</p>
            {request.needed_by ? <p>{neededLine(request)}</p> : null}
            {request.target_price ? <p>Hopes to pay {money(request.target_price, request.target_currency)} for one</p> : null}
            {request.details ? <p className="whitespace-pre-line break-words">{request.details}</p> : null}
            {request.product ? <Link to={`/catalogue/products/edit/${request.product.id}`} className="block font-medium underline underline-offset-4">{request.product.name}</Link> : null}
            {request.photos.length ? <div className="flex flex-wrap gap-3">{request.photos.map((photo) => <PrivatePhoto key={photo} path={`getRequestPhoto/${photo}`} alt="Photo from the customer" className="h-28 w-28" opens />)}</div> : null}
            {request.closed_reason ? <p className="text-sm text-zinc-500">Closed: {request.closed_reason}</p> : null}
          </section>
          <section className="admin-card space-y-3 p-5">
            <h2 className="admin-section-title">Customer</h2>
            <p className="font-medium">{request.customer.name}</p>
            <p className="break-words text-sm text-zinc-500">{[request.customer.email, phone].filter(Boolean).join(" · ")}</p>
            <Link to={`/customers/messages/request-${id}`} className="admin-btn-outline inline-flex">Messages about this request</Link>
            <p className="text-sm text-zinc-500">When you ask suppliers, do not give them the customer’s name, phone or address. We promise that to the customer.</p>
          </section>
          {canEdit && !closed ? (
            <section className="admin-card space-y-3 p-5">
              {reason === null ? <button type="button" onClick={() => setReason("")} className="admin-btn-outline">Close this request</button> : (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void post("closeQuoteRequest", { reason: reason.trim() }, "Request closed").then(() => setReason(null)); }}>
                  <label htmlFor="close-reason" className="admin-label">Why? The customer reads this</label>
                  <input id="close-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} required placeholder="We found no good supplier" className="admin-input w-full" />
                  <div className="flex gap-3"><button type="submit" disabled={!reason.trim()} className="admin-btn-danger">Close it</button><button type="button" onClick={() => setReason(null)} className="admin-btn-outline">Not now</button></div>
                </form>
              )}
            </section>
          ) : null}
        </div>

        <div className="space-y-5">
          {request.quotes.map((quote) => writing === quote.id ? (
            <QuoteForm key={quote.id} request={request} quote={quote} currencies={currencies} onSent={(d) => { setData(d); setWriting(null); }} onCancel={() => setWriting(null)} />
          ) : (
            <section key={quote.id} className="admin-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-medium">{quoteName(quote)}</h2><span className={`admin-badge ${QUOTE_STATE[quote.state][1]}`}>{quote.state === "offered" && quote.changes_asked ? "Changes asked" : QUOTE_STATE[quote.state][0]}</span></div>
              <div className="flex gap-4">
                {quote.has_photo ? <PrivatePhoto path={`getQuotePhoto/${quote.id}`} alt={quote.title} className="h-20 w-20" opens /> : quote.product_image ? <img src={quote.product_image} alt="" className="h-20 w-20 rounded-lg bg-white object-contain" /> : null}
                <div className="min-w-0">
                  <p className="break-words font-semibold">{quote.title}</p>
                  {quote.description ? <p className="whitespace-pre-line break-words text-sm">{quote.description}</p> : null}
                  <p className="mt-1"><strong>{exactTzs(quote.unit_price_tzs)}</strong> for one{quote.currency_code === "TZS" ? "" : ` (${money(quote.unit_price, quote.currency_code)})`}</p>
                  <p>{exactTzs(quote.total_tzs)} for {quote.quantity.toLocaleString("en-US")}</p>
                  <p className="text-sm text-zinc-500">{quoteState(quote)}</p>
                </div>
              </div>
              {quote.note ? <p className="whitespace-pre-line break-words text-sm">{quote.note}</p> : null}
              {changes(quote).map((line) => <p key={line} className="text-sm text-zinc-500">{line}</p>)}
              {quote.order ? <Link to={`/orders/view/${quote.order.id}`} className="admin-btn-outline inline-flex">Open order {quote.order.order_number}</Link> : null}
              {canEdit && !closed && quote.state !== "accepted" ? (
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => setWriting(quote.id)} className="admin-btn-outline">Change this price</button>
                  {quote.state === "declined" ? null : <button type="button" onClick={() => void withdraw(quote)} className="admin-btn-outline">Take it back</button>}
                </div>
              ) : null}
            </section>
          ))}
          {canEdit && request.state !== "closed" && writing === null && request.quotes.length ? <button type="button" onClick={() => setWriting("new")} className="admin-btn-outline">{request.state === "ordered" ? "Send a price for one more order" : "Send another price to compare"}</button> : null}
          {canEdit && request.state !== "closed" && (writing === "new" || request.quotes.length === 0) ? <QuoteForm request={request} currencies={currencies} onSent={(d) => { setData(d); setWriting(null); }} onCancel={request.quotes.length ? () => setWriting(null) : null} /> : null}
          {closed && request.quotes.length === 0 ? <p className="admin-card p-5 text-zinc-500">No price was sent.</p> : null}
        </div>
      </div>
    </div>
  );
}
