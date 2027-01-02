import React from "react";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { useToast } from "@/hooks/toast.js";
import CopyValue, { BankValues } from "@/components/shop/CopyValue.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { SHIPPING } from "@shared/shipping.js";
import { COPY, copyAmount, exactTzs } from "@shared/settlement.js";
import { dateLocale } from "@shared/i18n/translate.js";

/** The shipping price of a paid order: wait for it, answer it, pay it. */
export default function ShippingQuote({ order, quote, onChanged }) {
  const { showToast } = useToast();
  const [busy, setBusy] = React.useState("");
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;

  const answer = async (accept) => {
    setBusy(accept ? "yes" : "no");
    try {
      await api.post(`/api/v1/customer/answerShippingQuote/${order.id}`, { quote_id: quote.id, accept });
    } catch (err) {
      const problems = err?.response?.data?.errors;
      showToast(problems ? Object.values(problems).flat()[0] : SHIPPING.failed, "error");
    }
    setBusy("");
    onChanged();
  };

  const muted = { color: "var(--text-secondary)" };
  if (!quote) return <p className="text-sm" style={muted}>{SHIPPING.waiting}</p>;
  if (["expired", "declined"].includes(quote.status)) {
    return (
      <>
        <p className="text-sm">{SHIPPING[quote.status]}</p>
        <WriteToUs order={order.id} className="btn-soft w-full" />
      </>
    );
  }
  if (quote.status === "paid") return <p className="text-sm">{exactTzs(quote.amount_tzs)}. {SHIPPING.paid}</p>;

  const amount = (
    <>
      <p className="text-xl font-bold select-all">{exactTzs(quote.amount_tzs)}</p>
      {displayCode && displayCode !== "TZS" ? <p className="text-sm">About {formatMoneyTzs(quote.amount_tzs)}. You pay in shillings.</p> : null}
    </>
  );
  if (quote.status === "accepted") {
    return (
      <div className="space-y-3 p-4" style={{ background: "var(--brand-primary-soft)", borderRadius: "var(--radius-md)" }}>
        <p className="font-semibold">{SHIPPING.accepted}</p>
        <CopyValue value={copyAmount(quote.amount_tzs)} label={COPY.amount}>{amount}</CopyValue>
        <p className="whitespace-pre-line break-words text-sm select-all">{quote.instructions}</p>
        <BankValues instructions={quote.instructions} reference={quote.reference} />
        <p className="text-sm" style={muted}>{SHIPPING.acceptedNote}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm">{SHIPPING.offered}</p>
      <div className="space-y-1 p-4" style={{ background: "var(--brand-primary-soft)", borderRadius: "var(--radius-md)" }}>
        {amount}
        {quote.note ? <p className="text-sm" data-own="1">{quote.note}</p> : null}
        <p className="text-sm" style={muted}>Valid until {new Date(`${quote.valid_until}T12:00:00`).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}. {SHIPPING.notIncluded}</p>
      </div>
      <button type="button" disabled={busy !== ""} onClick={() => void answer(true)} className="btn-primary w-full disabled:opacity-50">{busy === "yes" ? "Saving…" : SHIPPING.accept}</button>
      <button type="button" disabled={busy !== ""} onClick={() => void answer(false)} className="btn-outline w-full disabled:opacity-50">{busy === "no" ? "Saving…" : SHIPPING.refuse}</button>
    </div>
  );
}
