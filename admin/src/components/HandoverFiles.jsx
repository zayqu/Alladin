import React from "react";
import toast from "react-hot-toast";
import { DocumentTextIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import PrivatePhoto from "@/components/PrivatePhoto.jsx";
import { HANDOVER } from "@shared/handover.js";
import { OWN_AGENT } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { smallPhoto } from "@shared/smallPhoto.js";

const LIMIT = 7 * 1024 * 1024;

/** Photos of the goods and signed papers, kept with the order. The customer sees them and gets an email. */
export default function HandoverFiles({ order, files, canEdit, onChanged }) {
  const input = React.useRef(null);
  const [chosen, setChosen] = React.useState([]);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const canAdd = canEdit && order.payment_status === "paid" && ["processing", "shipped", "delivered"].includes(order.order_status);
  if (!canAdd && files.length === 0) return null;

  const run = async (work, failed) => {
    setBusy(true);
    try {
      const { data } = await work();
      toast.success(data.message);
      setChosen([]);
      setNote("");
      if (input.current) input.current.value = "";
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, failed));
    } finally {
      setBusy(false);
    }
  };
  const save = async (event) => {
    event.preventDefault();
    const small = await Promise.all(chosen.map((file) => smallPhoto(file)));
    if (small.reduce((sum, file) => sum + file.size, 0) > LIMIT) return toast.error("Together these files are too big. Send fewer at a time.");
    const form = new FormData();
    small.forEach((file) => form.append("files[]", file));
    if (note.trim()) form.append("note", note.trim());
    return run(() => api.post(`/api/v1/admin/addHandoverFiles/${order.id}`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 }), "Could not save the files");
  };
  const remove = async (file) => {
    const ok = await confirm({ title: "Take this file away?", message: "The customer no longer sees it.", confirmLabel: "Take it away", variant: "danger" });
    if (ok) await run(() => api.post(`/api/v1/admin/removeHandoverFile/${file.id}`), "Could not take it away");
  };
  const openPdf = async (file) => {
    try {
      const { data } = await api.get(`/api/v1/admin/getHandoverFile/${file.id}`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      Object.assign(document.createElement("a"), { href: url, download: `${order.order_number}-${file.id}.pdf` }).click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      toast.error("Could not open the file");
    }
  };

  return (
    <section className="admin-card space-y-4 p-5">
      <div>
        <h2 className="admin-section-title">{HANDOVER.title}</h2>
        <p className="mt-1 text-sm text-zinc-500">{order.shipping_by === OWN_AGENT ? "Photos of the cartons and the agent’s signed receipt." : "Photos of the cartons and the papers of the shipping company."} The customer sees them in the order and gets an email.</p>
      </div>
      {files.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {files.map((file) => (
            <li key={file.id} className="min-w-0 text-sm">
              {file.file === "pdf" ? <button type="button" onClick={() => void openPdf(file)} className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg bg-zinc-100 font-semibold dark:bg-zinc-800"><DocumentTextIcon className="h-8 w-8" aria-hidden />PDF paper</button>
                : <PrivatePhoto path={`getHandoverFile/${file.id}`} alt={file.note || HANDOVER.photo} className="aspect-square w-full" opens />}
              {file.note ? <p className="mt-1.5 break-words">{file.note}</p> : null}
              <p className="mt-1 text-zinc-500">{serverDate(file.created_at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
              {canEdit ? <button type="button" disabled={busy} onClick={() => void remove(file)} className="py-1 font-medium underline underline-offset-4">Take away</button> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {canAdd ? (
        <form onSubmit={(e) => void save(e)} className="space-y-3">
          <input ref={input} type="file" multiple accept="image/*,application/pdf" aria-label="Photos or PDF files" onChange={(e) => setChosen([...e.target.files].slice(0, 6))} className="admin-input w-full file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-inherit" />
          {chosen.length ? (
            <>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} aria-label="What is it?" placeholder="What is it? e.g. Receipt signed by the agent, 4 cartons" className="admin-input w-full" />
              <button type="submit" disabled={busy} className="admin-btn-primary w-full sm:w-auto">{busy ? "Saving…" : `Save ${chosen.length} ${chosen.length === 1 ? "file" : "files"} in this order`}</button>
            </>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
