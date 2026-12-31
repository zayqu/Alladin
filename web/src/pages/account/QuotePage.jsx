import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useToast } from "@/hooks/toast.js";
import { useQuoteRequest } from "@/hooks/useQuoteRequest.js";
import { saveBuyNow } from "@/utils/buyNow.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { QuotePhoto, RequestProblem, Rows, ShillingAmount } from "@/components/shop/RequestParts.jsx";
import { exactTzs } from "@shared/settlement.js";
import { REQUESTS, changes, isOpen, quoteName, quoteState, serverProblems, terms } from "@shared/requests.js";

/** One price: what it is, its terms, and accept, ask for changes or refuse. */
export default function QuotePage() {
  const { id, quoteId } = useParams();
  const { status, request, load, set } = useQuoteRequest(id);
  const quote = request?.quotes.find((q) => String(q.id) === quoteId);
  usePageHead(quote ? quoteName(quote) : REQUESTS.title, { noindex: true });
  const navigate = useNavigate();
  const { showToast } = useToast();
  /** "", "accept", "changes" or "decline" */
  const [doing, setDoing] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [parts, setParts] = React.useState([]);
  const [details, setDetails] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const back = `/account/requests/${id}`;

  if (status !== "ready") return <AccountShell title={REQUESTS.title}><RequestProblem status={status} onRetry={() => void load()} /></AccountShell>;
  // Replaced by a newer version, or taken back: the request shows what counts now.
  if (!quote) {
    return (
      <AccountShell title={request.number}>
        <StoreNotice action={<Link to={back} className="btn-outline">{REQUESTS.open}</Link>}>This price is no longer valid. Open the request to see the newest one.</StoreNotice>
      </AccountShell>
    );
  }

  const answer = async (kind) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/api/v1/customer/answerQuote/${id}`, { quote_id: quote.id, answer: kind, parts: kind === "changes" ? parts : undefined, details: kind === "changes" ? details.trim() || undefined : undefined });
      set(data.request);
      if (kind !== "decline") showToast(REQUESTS.changed);
      navigate(back, { replace: true });
    } catch (e) {
      showToast(Object.values(serverProblems(e))[0] ?? REQUESTS.failed, "error");
      void load();
    }
    setBusy(false);
  };
  const toCheckout = () => {
    if (saveBuyNow({ quote: quote.id, items: [], from: back })) navigate("/checkout?buy=now");
    else showToast("Allow this site to store data, then try again.", "error");
  };
  const open = isOpen(quote) && request.state !== "closed";
  const different = changes(quote);
  const muted = { color: "var(--text-secondary)" };

  return (
    <AccountShell title={quoteName(quote)}>
      <Link to={back} className="mb-4 inline-block py-1 font-medium">‹ {request.number}</Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        <div className="space-y-6">
          {different.length ? <StorePanel><h2 className="text-sm" style={muted}>Changed from version {quote.before.version}</h2>{different.map((line) => <p key={line} className="!mt-2 font-medium">{line}</p>)}</StorePanel> : null}
          <StorePanel>
            <div className="flex gap-4">
              <QuotePhoto quote={quote} className="h-28 w-28" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold" data-own="1">{quote.title}</h2>
                {quote.description ? <p className="mt-1 whitespace-pre-line break-words" data-own="1">{quote.description}</p> : null}
                {quote.product ? <Link to={`/products/${quote.product.slug}`} className="mt-2 inline-block font-semibold underline underline-offset-4">See it in the shop</Link> : null}
              </div>
            </div>
            {quote.note ? <p className="whitespace-pre-line break-words" data-own="1">{quote.note}</p> : null}
          </StorePanel>
          <section><h2 className="mb-3 text-lg font-semibold">{REQUESTS.terms}</h2><Rows rows={terms(quote)} /></section>
        </div>

        <StorePanel className="lg:sticky lg:top-28">
          <div>
            <p className="text-sm" style={muted}>Total before shipping</p>
            <ShillingAmount tzs={quote.total_tzs} />
            <p className="mt-1">{quote.quantity.toLocaleString("en-US")} × {exactTzs(quote.unit_price_tzs)}</p>
            <p className={`mt-2 text-sm font-medium ${quote.state === "expired" ? "text-red-700 dark:text-red-400" : ""}`}>{quoteState(quote)}</p>
          </div>
          {quote.order ? <Link to={`/account/orders/${quote.order.id}`} className="btn-primary block text-center">{REQUESTS.orderOpen}</Link> : null}
          {quote.state === "expired" && request.state !== "closed" ? <button type="button" disabled={busy || request.state === "looking"} onClick={() => void answer("update")} className="btn-primary w-full disabled:opacity-60">{request.state === "looking" ? "We are working on a new price" : REQUESTS.update}</button> : null}

          {open && doing === "" ? (
            <div className="space-y-3">
              <button type="button" className="btn-primary w-full" onClick={() => setDoing("accept")}>{REQUESTS.accept}</button>
              <button type="button" className="btn-soft w-full" onClick={() => setDoing("changes")}>{REQUESTS.change}</button>
              <button type="button" className="btn-outline w-full" onClick={() => setDoing("decline")}>{REQUESTS.decline}</button>
            </div>
          ) : null}
          {open && doing === "accept" ? (
            <div className="space-y-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h2 className="text-lg font-semibold">{REQUESTS.acceptTitle}</h2>
              <p className="text-sm">{REQUESTS.acceptNote}</p>
              <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-(--brand-primary)" /><span>{REQUESTS.acceptTick}</span></label>
              <button type="button" disabled={!agreed} className="btn-primary w-full disabled:opacity-50" onClick={toCheckout}>{REQUESTS.acceptNext}</button>
              <button type="button" className="btn-outline w-full" onClick={() => setDoing("")}>{REQUESTS.notNow}</button>
            </div>
          ) : null}
          {open && doing === "changes" ? (
            <form className="space-y-4 border-t pt-4" style={{ borderColor: "var(--border)" }} onSubmit={(e) => { e.preventDefault(); void answer("changes"); }}>
              <h2 className="text-lg font-semibold">{REQUESTS.changeTitle}</h2>
              <div className="flex flex-wrap gap-2">{REQUESTS.changeParts.map((part) => <button key={part} type="button" className="store-chip" aria-pressed={parts.includes(part)} onClick={() => setParts((all) => (all.includes(part) ? all.filter((p) => p !== part) : [...all, part]))}>{part}</button>)}</div>
              <div><label htmlFor="change-details" className="mb-1.5 block text-sm font-medium" style={muted}>{REQUESTS.changeDetails}</label><textarea id="change-details" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} className="store-input resize-none" /></div>
              <p className="text-sm" style={muted}>{REQUESTS.changeNote}</p>
              <button type="submit" disabled={busy || (!parts.length && !details.trim())} className="btn-primary w-full disabled:opacity-50">{REQUESTS.changeSend}</button>
              <button type="button" className="btn-outline w-full" onClick={() => setDoing("")}>{REQUESTS.notNow}</button>
            </form>
          ) : null}
          {open && doing === "decline" ? (
            <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h2 className="font-semibold">{REQUESTS.declineAsk}</h2>
              <button type="button" disabled={busy} className="btn-outline is-danger w-full" onClick={() => void answer("decline")}>{REQUESTS.decline}</button>
              <button type="button" className="btn-outline w-full" onClick={() => setDoing("")}>{REQUESTS.notNow}</button>
            </div>
          ) : null}
          <Link to={`/account/messages/request-${id}`} className="block py-1 text-center font-semibold underline underline-offset-4">{REQUESTS.question}</Link>
          <p className="text-sm" style={muted}>{REQUESTS.notOrder}</p>
        </StorePanel>
      </div>
    </AccountShell>
  );
}
