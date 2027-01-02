import { CheckCircleIcon, ClockIcon, ExclamationCircleIcon } from "@heroicons/react/24/outline";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import PrivatePhoto from "@/components/shop/PrivatePhoto.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { exactTzs } from "@shared/settlement.js";
import { REQUESTS, requestState } from "@shared/requests.js";

const LOOK = {
  good: [CheckCircleIcon, "text-green-700 dark:text-green-400"],
  warn: [ExclamationCircleIcon, "text-red-700 dark:text-red-400"],
  plain: [ClockIcon, ""],
};

export function RequestStateLine({ row }) {
  const { text, tone } = requestState(row);
  const [Icon, color] = LOOK[tone];
  return <span className={`mt-1 flex items-start gap-1.5 text-sm ${color}`} style={color ? undefined : { color: "var(--text-secondary)" }}><Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{text}</span>;
}

/** The photo of a price: ours of this offer, or the shop's of the product. */
export function QuotePhoto({ quote, className }) {
  return quote.product_image && !quote.has_photo
    ? <img src={quote.product_image} alt="" className={`${className ?? "h-16 w-16"} shrink-0 rounded-lg bg-white object-contain`} />
    : <PrivatePhoto path={quote.has_photo ? `getQuotePhoto/${quote.id}` : null} className={className} opens={quote.has_photo} alt={quote.title} />;
}

/** Shillings are what counts; the customer's own currency stands beside it as an estimate. */
export function ShillingAmount({ tzs, className = "text-2xl font-bold" }) {
  const code = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;
  return (
    <div>
      <p className={className}>{exactTzs(tzs)}</p>
      {code && code !== "TZS" ? <p className="text-sm" style={{ color: "var(--text-secondary)" }}>About {formatMoneyTzs(tzs)}.</p> : null}
    </div>
  );
}

export function RequestProblem({ status, onRetry }) {
  if (status === "loading") return <PageSpinner />;
  return (
    <div className="space-y-4 py-16 text-center">
      <p className="font-semibold">{status === "missing" ? REQUESTS.missing : REQUESTS.loadFailed}</p>
      {status === "missing" ? null : <button type="button" className="btn-primary" onClick={onRetry}>{REQUESTS.retry}</button>}
    </div>
  );
}

export function Rows({ rows }) {
  return (
    <dl className="store-group">
      {rows.map(([title, text]) => (
        <div key={title} className="store-group__row !block !py-3">
          <dt className="text-sm" style={{ color: "var(--text-secondary)" }}>{title}</dt>
          <dd className="font-medium">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
