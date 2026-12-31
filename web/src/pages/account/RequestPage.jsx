import React from "react";
import { countryName } from "@shared/i18n/translate.js";
import { Link, useParams } from "react-router-dom";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useToast } from "@/hooks/toast.js";
import { useQuoteRequest } from "@/hooks/useQuoteRequest.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PrivatePhoto from "@/components/shop/PrivatePhoto.jsx";
import { QuotePhoto, RequestProblem, RequestStateLine } from "@/components/shop/RequestParts.jsx";
import { exactTzs } from "@shared/settlement.js";
import { REQUESTS, amountLine, compareRows, isOpen, neededLine, progress, quoteName, quoteState } from "@shared/requests.js";

/** One request: how far it is, the prices beside each other, and the way to the messages. */
export default function RequestPage() {
  const { id } = useParams();
  const { status, request, load, set } = useQuoteRequest(id);
  usePageHead(request?.number ?? REQUESTS.title, { noindex: true });
  const { showToast } = useToast();
  const [closing, setClosing] = React.useState(false);
  const muted = { color: "var(--text-secondary)" };

  if (status !== "ready") return <AccountShell title={REQUESTS.title}><RequestProblem status={status} onRetry={() => void load()} /></AccountShell>;
  const open = request.quotes.filter(isOpen);
  const close = async () => {
    try {
      const { data } = await api.post(`/api/v1/customer/closeQuoteRequest/${id}`);
      set(data.request);
    } catch {
      showToast(REQUESTS.failed, "error");
    }
    setClosing(false);
  };

  return (
    <AccountShell title={request.number} >
      <Link to="/account/requests" className="mb-4 inline-block py-1 font-medium">‹ {REQUESTS.title}</Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <div className="space-y-8">
          <section>
            <h2 className="break-words text-xl font-semibold">{request.what}</h2>
            <p className="mt-1" style={muted}>{amountLine(request)}, {countryName(request.deliver_country)}{request.needed_by ? `. ${neededLine(request)}` : ""}</p>
            <RequestStateLine row={request} />
            {request.details ? <p className="mt-3 whitespace-pre-line break-words" data-own="1">{request.details}</p> : null}
            {request.product ? <Link to={`/products/${request.product.slug}`} className="mt-3 inline-block font-semibold underline underline-offset-4" data-own="1">{request.product.name}</Link> : null}
            {request.photos.length ? <div className="mt-4 flex flex-wrap gap-3">{request.photos.map((photo) => <PrivatePhoto key={photo} path={`getRequestPhoto/${photo}`} alt={REQUESTS.photosTitle} className="h-24 w-24" opens />)}</div> : null}
          </section>

          {request.quotes.length ? (
            <section>
              <h2 className="mb-1 text-lg font-semibold">{REQUESTS.prices}</h2>
              {open.length > 1 ? <p className="mb-3 text-sm" style={muted}>{REQUESTS.compareNote}</p> : null}
              <div className={`mt-3 grid gap-4 ${request.quotes.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {request.quotes.map((quote) => (
                  <article key={quote.id} className="flex flex-col gap-4 p-5" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-lg)" }}>
                    <div className="flex gap-3">
                      <QuotePhoto quote={quote} />
                      <div className="min-w-0">
                        <p className="text-sm" style={muted}>{quoteName(quote)}</p>
                        <h3 className="break-words font-semibold" data-own="1">{quote.title}</h3>
                      </div>
                    </div>
                    {isOpen(quote) ? (
                      <dl className="space-y-1.5 text-sm">
                        {compareRows(quote).map(([title, text]) => <div key={title} className="flex justify-between gap-4"><dt style={muted}>{title}</dt><dd className="text-right font-semibold">{text}</dd></div>)}
                      </dl>
                    ) : <p className="text-sm">{exactTzs(quote.unit_price_tzs)} each. {quoteState(quote)}</p>}
                    <Link to={quote.order ? `/account/orders/${quote.order.id}` : `/account/requests/${id}/prices/${quote.id}`} className={`${isOpen(quote) && request.state !== "ordered" ? "btn-primary" : "btn-outline"} mt-auto block text-center`}>{quote.order ? REQUESTS.orderOpen : isOpen(quote) && request.state !== "ordered" ? "See and accept" : REQUESTS.open}</Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="space-y-6">
          {request.state === "closed" ? null : (
            <section>
              <h2 className="mb-3 text-lg font-semibold">{REQUESTS.progress}</h2>
              <ol className="store-group">
                {progress(request).map((step) => (
                  <li key={step.title} className="store-group__row !items-start">
                    {step.done ? <CheckCircleIcon className="h-6 w-6 shrink-0 text-green-700 dark:text-green-400" aria-label="Done" /> : <span className="m-0.5 h-5 w-5 shrink-0 rounded-full border-2" style={{ borderColor: "var(--border-strong, var(--border))" }} aria-label="Not yet" />}
                    <span className="min-w-0 flex-1"><span className="block font-medium">{step.title}</span>{step.hint ? <span className="block text-sm" style={muted}>{step.hint}</span> : null}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className="store-group">
            <Link to={`/account/messages/request-${id}`} className="store-group__row">
              <span className="min-w-0 flex-1"><span className="block font-medium">{REQUESTS.messages}</span>{request.unread ? <span className="block text-sm font-semibold">{request.unread} new</span> : null}</span>
              <ChevronRightIcon className="h-5 w-5 shrink-0" style={muted} aria-hidden />
            </Link>
          </div>
          {["ordered", "closed"].includes(request.state) ? null : closing ? (
            <div role="alertdialog" aria-label={REQUESTS.closeAsk} className="space-y-3">
              <p>{REQUESTS.closeAsk}</p>
              <div className="flex gap-3"><button type="button" className="btn-outline is-danger flex-1" onClick={() => void close()}>{REQUESTS.closeYes}</button><button type="button" className="btn-outline flex-1" onClick={() => setClosing(false)}>{REQUESTS.notNow}</button></div>
            </div>
          ) : <button type="button" className="btn-outline w-full" onClick={() => setClosing(true)}>{REQUESTS.close}</button>}
        </div>
      </div>
    </AccountShell>
  );
}
