import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon, DocumentTextIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import api from "@/api/http";
import PrivatePhoto from "@/components/PrivatePhoto.jsx";
import { AGENT_STEPS, agentPrice, packedSize } from "@/utils/agentSteps.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { smallPhoto } from "@shared/smallPhoto.js";

const DAYS = [["7", "7 days"], ["14", "14 days"], ["30", "30 days"]];

/** The price of the agent for one packed order. */
function PriceForm({ job, currencies, busy, onSend, onRefuse }) {
  const [form, setForm] = React.useState({ amount: job.amount ?? "", currency_code: job.currency_code ?? (currencies.includes("USD") ? "USD" : currencies[0]), travel_time: job.travel_time ?? "", note: job.answer ?? "", days: "14" });
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); void onSend(form); }} className="space-y-4">
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <label className="block min-w-0"><span className="admin-label">Your price for everything</span><input name="amount" type="number" min="0.01" step="any" required value={form.amount} onChange={set} className="admin-input w-full" /></label>
        <label className="block"><span className="admin-label">Currency</span><select name="currency_code" value={form.currency_code} onChange={set} className="admin-input">{currencies.map((code) => <option key={code}>{code}</option>)}</select></label>
      </div>
      <label className="block"><span className="admin-label">How long does it take, and how?</span><input name="travel_time" required maxLength={60} value={form.travel_time} onChange={set} placeholder="35 days by sea" className="admin-input w-full" /></label>
      <label className="block"><span className="admin-label">What is included, and what is not? (optional)</span><textarea name="note" rows={3} maxLength={500} value={form.note} onChange={set} placeholder="To the door. Import tax not included." className="admin-input w-full" /></label>
      <label className="block"><span className="admin-label">The price is valid for</span><select name="days" value={form.days} onChange={set} className="admin-input w-full">{DAYS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="admin-btn-primary">{busy ? "Sending…" : "Send this price"}</button>
        {job.step === "refused" ? null : <button type="button" disabled={busy} onClick={() => void onRefuse(form.note)} className="admin-btn-outline">I cannot ship this</button>}
      </div>
    </form>
  );
}

function Proof({ job, busy, onAdd }) {
  const [files, setFiles] = React.useState([]);
  const [note, setNote] = React.useState("");
  const openPdf = async (file) => {
    try {
      const { data } = await api.get(`/api/v1/agent/getHandoverFile/${file.id}`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      Object.assign(document.createElement("a"), { href: url, download: `${job.order_number}-${file.id}.pdf` }).click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      toast.error("Could not open the file");
    }
  };
  return (
    <section className="admin-card space-y-4 p-5">
      <h2 className="admin-section-title">Photos and papers</h2>
      <p className="text-sm text-zinc-500">Photos of the cartons, transport papers, the signed receipt. The customer sees them.</p>
      {job.files.length ? (
        <ul className="flex flex-wrap gap-3">
          {job.files.map((file) => (
            <li key={file.id}>{file.file === "pdf"
              ? <button type="button" onClick={() => void openPdf(file)} className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg bg-zinc-100 text-sm font-semibold dark:bg-zinc-800"><DocumentTextIcon className="h-7 w-7" aria-hidden />PDF</button>
              : <PrivatePhoto base="agent" path={`getHandoverFile/${file.id}`} alt={file.note || "Photo"} className="h-24 w-24" opens />}</li>
          ))}
        </ul>
      ) : null}
      {["way", "done"].includes(job.step) ? (
        <form key={job.files.length} onSubmit={(e) => { e.preventDefault(); void onAdd(files, note).then(() => { setFiles([]); setNote(""); }); }} className="space-y-3">
          <input type="file" multiple accept="image/*,application/pdf" aria-label="Photos or PDF files" onChange={(e) => setFiles([...e.target.files].slice(0, 6))} className="admin-input w-full file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-inherit" />
          {files.length ? (
            <>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="What is it?" placeholder="What is it? e.g. Receipt signed by the customer" className="admin-input w-full" />
              <button type="submit" disabled={busy} className="admin-btn-primary">{busy ? "Saving…" : `Save ${files.length} ${files.length === 1 ? "file" : "files"}`}</button>
            </>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}

/** One order: what it is, the price, and later the way to the customer. */
export default function AgentJobPage() {
  const { id } = useParams();
  const [data, setData] = React.useState(null);
  const [failed, setFailed] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [place, setPlace] = React.useState(null);
  const [news, setNews] = React.useState("");
  const load = React.useCallback(() => api.get(`/api/v1/agent/getJob/${id}`).then((r) => { setData(r.data); setFailed(""); }, (e) => setFailed(formatApiErrorMessage(e, "This order could not be loaded"))), [id]);
  React.useEffect(() => void load(), [load]);

  if (failed) return <div role="alert" className="admin-card space-y-4 p-8 text-center"><p>{failed}</p><button type="button" onClick={() => void load()} className="admin-btn-primary">Try again</button></div>;
  if (!data) return <div className="flex h-64 items-center justify-center"><div className="admin-spinner" role="status" aria-label="Loading" /></div>;

  const { job, places, currencies } = data;
  const act = async (path, body, options) => {
    setBusy(true);
    try {
      const { data: answer } = await api.post(`/api/v1/agent/${path}/${id}`, body, options);
      toast.success(answer.message);
      setNews("");
      await load();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setBusy(false);
    }
  };
  const addFiles = async (files, note) => {
    const form = new FormData();
    (await Promise.all(files.map((file) => smallPhoto(file)))).forEach((file) => form.append("files[]", file));
    if (note.trim()) form.append("note", note.trim());
    await act("addHandoverFiles", form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 });
  };
  const to = job.deliver_to;
  const now = place ?? job.place_id;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Link to="/agent" className="admin-icon-btn shrink-0" aria-label="Back to your orders"><ArrowLeftIcon className="h-5 w-5" aria-hidden /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="admin-page-title">{job.city}, {job.country}</h1>
          <p className="admin-page-subtitle">{job.order_number}{job.express ? " · Express" : ""}</p>
        </div>
        <span className={`admin-badge ${AGENT_STEPS[job.step][2]}`}>{AGENT_STEPS[job.step][0]}</span>
      </div>

      <section className="admin-card space-y-3 p-5">
        <h2 className="admin-section-title">The goods</h2>
        <p className="text-lg font-bold">{packedSize(job)}</p>
        <ul className="space-y-1">{job.items.map((item, i) => <li key={i}>{item.quantity} × {item.product_name}{item.color ? `, ${item.color}` : ""}</li>)}</ul>
        {job.express ? <p className="font-semibold">The customer wants express.</p> : null}
        {job.question ? <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{job.question}</p> : null}
      </section>

      {to ? (
        <section className="admin-card p-5">
          <h2 className="admin-section-title mb-2">Deliver to</h2>
          <p className="font-semibold">{to.customer_name}</p>
          <p><a href={`tel:${to.customer_phone}`} className="underline underline-offset-4">{to.customer_phone}</a></p>
          <p>{[to.shipping_address_line1, to.shipping_city, to.shipping_region, to.shipping_country].filter(Boolean).join(", ")}</p>
          {to.shipping_notes ? <p className="mt-2 text-zinc-500">{to.shipping_notes}</p> : null}
        </section>
      ) : null}

      {["price", "waiting", "expired", "refused"].includes(job.step) ? (
        <section className="admin-card space-y-4 p-5">
          <h2 className="admin-section-title">{job.step === "waiting" ? "Your price" : "What does it cost to ship this?"}</h2>
          {job.step === "waiting" ? <p>{agentPrice(job)}, {job.travel_time}. You can change it until Alladin has chosen.</p> : null}
          <PriceForm key={job.updated_at} job={job} currencies={currencies} busy={busy} onSend={(form) => act("offerPrice", form)} onRefuse={(note) => act("refuseJob", { note })} />
        </section>
      ) : null}
      {job.step === "chosen" ? <section className="admin-card p-5"><p><strong>Alladin chose your price: {agentPrice(job)}.</strong> Do not collect the goods yet. You get an email when the customer has paid the shipping.</p></section> : null}
      {job.step === "collect" ? (
        <section className="admin-card space-y-4 p-5">
          <h2 className="admin-section-title">Collect the goods</h2>
          <p>Shipping is paid. Count the cartons when you collect them, then press the button. The customer sees that the order is on the way.</p>
          <button type="button" disabled={busy} onClick={() => void act("goodsReceived")} className="admin-btn-primary">{busy ? "Saving…" : "We have the goods"}</button>
        </section>
      ) : null}
      {job.step === "way" ? (
        <section className="admin-card space-y-4 p-5">
          <h2 className="admin-section-title">Where are the goods now?</h2>
          <p className="text-zinc-600 dark:text-zinc-300">Tap the place. The customer sees it.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Place">
            {places.map((p) => <button key={p.id} type="button" onClick={() => setPlace(p.id)} aria-pressed={now === p.id} className="admin-btn-outline" style={now === p.id ? { borderColor: "var(--admin-accent)", boxShadow: "inset 0 0 0 1px var(--admin-accent)" } : undefined}>{p.name}</button>)}
          </div>
          <input value={news} onChange={(e) => setNews(e.target.value)} maxLength={300} aria-label="Note for the customer" placeholder="Note for the customer, if you like" className="admin-input w-full" />
          <button type="button" disabled={busy || !now || (now === job.place_id && !news.trim())} onClick={() => void act("updatePlace", { shipping_location_id: now, note: news.trim() || undefined })} className="admin-btn-primary">Tell the customer</button>
        </section>
      ) : null}
      {["collect", "way", "done"].includes(job.step) ? <Proof job={job} busy={busy} onAdd={addFiles} /> : null}
      {job.step === "way" ? (
        <section className="admin-card flex flex-wrap items-center gap-4 p-5">
          <p className="min-w-0 flex-1 basis-60">{job.files.length ? "Does the customer have everything?" : "First add a photo or the signed paper. Then you can finish."}</p>
          <button type="button" disabled={busy || !job.files.length} onClick={() => void act("goodsDelivered")} className="admin-btn-primary">The customer has the goods</button>
        </section>
      ) : null}
    </div>
  );
}
