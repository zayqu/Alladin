import React from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { PaperAirplaneIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { CHAT, dayAbove } from "@shared/messages.js";
import { serverDate } from "@shared/serverTime.js";
import { smallPhoto } from "@shared/smallPhoto.js";
import { makeUseThread } from "@shared/thread.js";

const useThread = makeUseThread(React, {
  http: api,
  read: (key) => `/api/v1/admin/getConversation/${key}`,
  send: (key) => `/api/v1/admin/sendMessage/${key}`,
  prepare: smallPhoto,
});
const onScreen = () => document.visibilityState === "visible";
const time = (value) => serverDate(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/** A private file of the customer: it is read with your own sign-in, never through an open address. */
function PrivateFile({ message }) {
  const [url, setUrl] = React.useState("");
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let address = "";
    let active = true;
    api.get(`/api/v1/admin/getMessageFile/${message.id}`, { responseType: "blob" })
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
  }, [message.id]);
  if (failed) return <p className="text-sm">{CHAT.photoFailed}</p>;
  if (!url) return message.file === "pdf" ? <p className="text-sm">PDF</p> : <div className="h-64 w-64 max-w-full animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700" aria-label="Opening the file" />;
  if (message.file === "pdf") return <a href={url} download={`message-${message.id}.pdf`} className="font-medium underline underline-offset-4">{CHAT.openFile}</a>;
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="Photo, opens large" className="h-64 w-64 max-w-full rounded-lg object-cover" /></a>;
}

const Bubble = ({ mine, children }) => (
  <div className={`w-fit max-w-[85%] space-y-2 rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${mine ? "ml-auto" : "bg-zinc-100 dark:bg-zinc-800"}`} style={mine ? { background: "color-mix(in srgb, #eaae36 18%, transparent)" } : undefined}>{children}</div>
);

/** One conversation with a customer: read, answer, or say that no answer is needed. */
export default function CustomerConversation({ name, canEdit, onChanged }) {
  const chat = useThread(name, { isActive: onScreen });
  const [text, setText] = React.useState("");
  const [file, setFile] = React.useState(null);
  const list = React.useRef(null);
  const newest = `${chat.messages.at(-1)?.id}/${chat.outbox.length}`;
  const told = React.useRef(onChanged);
  React.useEffect(() => { told.current = onChanged; });
  React.useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    told.current();
  }, [newest]);

  if (chat.status === "loading") return <div className="flex flex-1 items-center justify-center"><div className="admin-spinner" /></div>;
  if (chat.status !== "ready") {
    return (
      <div className="space-y-4 p-8 text-center">
        <p>{chat.status === "missing" ? "This customer has no account, so messages cannot reach them." : "The conversation could not be loaded."}</p>
        {chat.status === "failed" ? <button type="button" onClick={() => void chat.reload()} className="admin-btn-primary">Try again</button> : null}
      </div>
    );
  }

  const send = (event) => {
    event?.preventDefault();
    if (!chat.write({ body: text, file })) return;
    setText("");
    setFile(null);
  };
  const close = async () => {
    try {
      await api.post(`/api/v1/admin/closeConversation/${name}`);
      await chat.reload();
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    }
  };
  const { customer, order, request } = chat;

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{customer.name}</h2>
          <p className="truncate text-sm text-zinc-500">{[customer.email, customer.phone && `${customer.country_code ?? ""}${customer.phone}`].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order ? <Link to={`/orders/view/${order.id}`} className="admin-btn-outline">{order.order_number}</Link> : null}
          {request ? <Link to={`/sourcing/requests/${request.id}`} className="admin-btn-outline">{request.number}</Link> : null}
          {chat.needs_answer && canEdit ? <button type="button" onClick={() => void close()} className="admin-btn-outline">No answer needed</button> : null}
        </div>
      </header>
      {chat.stale ? <p role="status" className="admin-notice m-3">{CHAT.offline}</p> : null}
      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-label={`Messages with ${customer.name}`} tabIndex={0}>
        {chat.more ? <div className="text-center"><button type="button" onClick={() => chat.loadOlder().catch(() => toast.error("Could not load"))} className="admin-btn-outline">{CHAT.older}</button></div> : null}
        {chat.messages.length + chat.outbox.length === 0 ? <p className="py-10 text-center text-zinc-500">No messages yet. The customer gets an email when you write.</p> : null}
        {chat.messages.map((message, n) => {
          const day = dayAbove(chat.messages, n);
          return (
            <React.Fragment key={message.id}>
              {day ? <p className="py-1 text-center text-sm text-zinc-500">{day}</p> : null}
              <Bubble mine={message.mine}>
                {message.product ? <Link to={`/catalogue/products/edit/${message.product.id}`} className="block text-sm font-medium underline underline-offset-4">{message.product.name}</Link> : null}
                {message.file ? <PrivateFile message={message} /> : null}
                {message.body ? <p className="whitespace-pre-line break-words">{message.body}</p> : null}
                <p className="text-xs text-zinc-600 dark:text-zinc-400">{message.sender ? `${message.sender}, ` : ""}{time(message.created_at)}</p>
              </Bubble>
            </React.Fragment>
          );
        })}
        {chat.outbox.map((item) => (
          <Bubble key={item.key} mine>
            {item.file ? <p className="text-sm font-medium">{item.file.name}</p> : null}
            {item.body ? <p className="whitespace-pre-line break-words">{item.body}</p> : null}
            {item.status === "sending" ? <p role="status" className="text-xs text-zinc-600 dark:text-zinc-400">{CHAT.sending}</p> : (
              <div role="alert" className="flex gap-4 text-sm text-red-600 dark:text-red-400">
                {item.error ? <span>{item.error}</span> : <button type="button" onClick={() => void chat.retry(item)} className="font-medium underline underline-offset-4">{CHAT.notSent}</button>}
                <button type="button" onClick={() => chat.drop(item.key)} className="underline underline-offset-4">{CHAT.remove}</button>
              </div>
            )}
          </Bubble>
        ))}
      </div>
      {canEdit ? (
        <form onSubmit={send} className="space-y-2 p-3" style={{ borderTop: "1px solid var(--line)" }}>
          {file ? <p className="flex items-center gap-2 text-sm"><span className="min-w-0 truncate">{file.name}</span><button type="button" onClick={() => setFile(null)} aria-label={CHAT.removeFile} className="p-1.5"><XMarkIcon className="h-4 w-4" /></button></p> : null}
          <div className="flex items-end gap-2">
            <label className="shrink-0 cursor-pointer rounded-lg p-2.5 focus-within:outline focus-within:outline-2" title="Add a photo or PDF">
              <PhotoIcon className="h-6 w-6" aria-hidden /><span className="sr-only">Add a photo or PDF</span>
              <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => { setFile(e.target.files[0] ?? null); e.target.value = ""; }} />
            </label>
            <textarea rows={Math.min(6, Math.max(2, text.split("\n").length))} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your answer" placeholder="Your answer" className="admin-input flex-1 resize-none" />
            <button type="submit" disabled={!text.trim() && !file} className="admin-btn-primary shrink-0"><PaperAirplaneIcon className="h-5 w-5" aria-hidden /><span className="sr-only">Send</span></button>
          </div>
        </form>
      ) : null}
    </>
  );
}
