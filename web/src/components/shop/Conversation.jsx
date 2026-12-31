import React from "react";
import { Link } from "react-router-dom";
import { PaperAirplaneIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import { smallPhoto } from "@shared/smallPhoto.js";
import { useUnreadStore } from "@/stores/unreadStore.js";
import { CHAT, dayAbove } from "@shared/messages.js";
import { serverDate } from "@shared/serverTime.js";
import { makeUseThread } from "@shared/thread.js";
import { dateLocale } from "@shared/i18n/translate.js";

const useThread = makeUseThread(React, {
  http: api,
  read: (topic) => `/api/v1/customer/getConversation/${topic}`,
  send: (topic) => `/api/v1/customer/sendMessage/${topic}`,
  prepare: smallPhoto,
});
const onScreen = () => document.visibilityState === "visible";
const time = (value) => serverDate(value).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });

/** A private photo or PDF: read with the customer's own sign-in, never through an open address. */
function PrivateFile({ message }) {
  const [url, setUrl] = React.useState("");
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let address = "";
    let active = true;
    api.get(`/api/v1/customer/getMessageFile/${message.id}`, { responseType: "blob", timeout: 60_000 })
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
  if (message.file === "pdf") return url ? <a href={url} download={`alladin-${message.id}.pdf`} className="font-semibold underline underline-offset-4">{CHAT.openFile}</a> : <p className="text-sm">{CHAT.pdf}</p>;
  if (!url) return <div className="h-56 w-56 max-w-full animate-pulse rounded-lg" style={{ background: "var(--bg-muted)" }} aria-label={CHAT.photo} />;
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={CHAT.photo} className="h-56 w-56 max-w-full rounded-lg object-cover" /></a>;
}

function Bubble({ mine, children }) {
  return (
    <div className={`w-fit max-w-[85%] space-y-2 px-4 py-2.5 sm:max-w-[70%] ${mine ? "ml-auto" : ""}`} style={{ borderRadius: "var(--radius-lg)", background: mine ? "var(--brand-primary-soft)" : "var(--bg-muted)" }}>
      {children}
    </div>
  );
}

/** One conversation: what was written, what is still on its way, and the field to write in. */
export default function Conversation({ topic, product }) {
  const chat = useThread(topic, { product, isActive: onScreen });
  const [text, setText] = React.useState("");
  const [file, setFile] = React.useState(null);
  const [about, setAbout] = React.useState(true);
  const list = React.useRef(null);
  const newest = `${chat.messages.at(-1)?.id}/${chat.outbox.length}`;
  const preview = React.useMemo(() => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : ""), [file]);
  React.useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // New messages are read here: show the last one, and let the number in the menu go down.
  React.useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    void useUnreadStore.getState().check();
  }, [newest]);

  if (chat.status === "loading") return <PageSpinner />;
  if (chat.status !== "ready") {
    return (
      <div className="space-y-4 p-8 text-center">
        <p className="font-semibold">{chat.status === "missing" ? CHAT.missing : CHAT.loadFailed}</p>
        {chat.status === "failed" ? <button type="button" onClick={() => void chat.reload()} className="btn-primary">{CHAT.retry}</button> : null}
      </div>
    );
  }

  const asked = about ? chat.about : null;
  const send = (event) => {
    event?.preventDefault();
    if (!chat.write({ body: text, file, product_id: asked?.id })) return;
    setText("");
    setFile(null);
    setAbout(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {chat.stale ? <StoreNotice className="m-3 !mb-0">{CHAT.offline}</StoreNotice> : null}
      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-label={CHAT.title} tabIndex={0}>
        {chat.more ? <div className="text-center"><button type="button" onClick={() => chat.loadOlder().catch(() => {})} className="btn-outline">{CHAT.older}</button></div> : null}
        {chat.messages.length + chat.outbox.length === 0 ? (
          <div className="mx-auto max-w-sm space-y-2 py-10 text-center">
            <h2 className="text-lg font-semibold">{CHAT.firstTitle}</h2>
            <p style={{ color: "var(--text-secondary)" }}>{CHAT.firstBody}</p>
          </div>
        ) : null}
        {chat.messages.map((message, n) => {
          const day = dayAbove(chat.messages, n);
          return (
            <React.Fragment key={message.id}>
              {day ? <p className="py-1 text-center text-sm" style={{ color: "var(--text-muted)" }}>{day}</p> : null}
              <Bubble mine={message.mine}>
                {message.product ? <Link to={`/products/${message.product.slug}`} className="block text-sm font-semibold underline underline-offset-4" data-own="1">{message.product.name}</Link> : null}
                {message.file ? <PrivateFile message={message} /> : null}
                {message.body ? <p className="whitespace-pre-line break-words" data-own="1">{message.body}</p> : null}
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{message.mine ? "" : "Alladin, "}{time(message.created_at)}</p>
              </Bubble>
            </React.Fragment>
          );
        })}
        {chat.outbox.map((item) => (
          <Bubble key={item.key} mine>
            {item.file ? <p className="text-sm font-semibold">{CHAT.photo}</p> : null}
            {item.body ? <p className="whitespace-pre-line break-words" data-own="1">{item.body}</p> : null}
            {item.status === "sending" ? (
              <p role="status" className="text-xs" style={{ color: "var(--text-secondary)" }}>{CHAT.sending}</p>
            ) : (
              <div role="alert" className="flex flex-wrap gap-x-4 text-sm text-red-700 dark:text-red-400">
                {item.error ? <p>{item.error}</p> : <button type="button" onClick={() => void chat.retry(item)} className="py-1 font-semibold underline underline-offset-4">{CHAT.notSent}</button>}
                <button type="button" onClick={() => chat.drop(item.key)} className="py-1 underline underline-offset-4">{CHAT.remove}</button>
              </div>
            )}
          </Bubble>
        ))}
      </div>

      <form onSubmit={send} className="space-y-2 border-t p-3" style={{ borderColor: "var(--border)" }}>
        {asked ? (
          <p className="flex items-center gap-2 text-sm">
            <span className="min-w-0 truncate">About <strong data-own="1">{asked.name}</strong></span>
            <button type="button" onClick={() => setAbout(false)} aria-label="Not about this product" className="p-1.5"><XMarkIcon className="h-4 w-4" /></button>
          </p>
        ) : null}
        {file ? (
          <p className="flex items-center gap-2 text-sm">
            {preview ? <img src={preview} alt="" className="h-14 w-14 rounded-lg object-cover" /> : null}
            <span className="min-w-0 truncate" data-own="1">{file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label={CHAT.removeFile} className="p-1.5"><XMarkIcon className="h-4 w-4" /></button>
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <label className="shrink-0 cursor-pointer rounded-lg p-3 focus-within:outline focus-within:outline-2" title={CHAT.attach}>
            <PhotoIcon className="h-6 w-6" aria-hidden />
            <span className="sr-only">{CHAT.attach}</span>
            <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => { setFile(e.target.files[0] ?? null); e.target.value = ""; }} />
          </label>
          <textarea
            rows={Math.min(5, text.split("\n").length)} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-label={CHAT.hint} placeholder={CHAT.hint} className="store-input !min-h-12 flex-1 resize-none"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) send(e); }}
          />
          <button type="submit" disabled={!text.trim() && !file} aria-label={CHAT.send} className="btn-primary !min-h-12 shrink-0 !px-4 disabled:opacity-50"><PaperAirplaneIcon className="h-5 w-5" aria-hidden /></button>
        </div>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>{CHAT.safe}</p>
      </form>
    </div>
  );
}
