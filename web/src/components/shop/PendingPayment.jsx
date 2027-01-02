import React from "react";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { useToast } from "@/hooks/toast.js";
import CopyValue, { BankValues } from "@/components/shop/CopyValue.jsx";
import PaymentProof from "@/components/shop/PaymentProof.jsx";
import PayPalButton from "@/components/shop/PayPalButton.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { HOLD, PART_PAID, holdEndsIn, holdState } from "@shared/orderHelp.js";
import { proofWaiting } from "@shared/paymentProof.js";
import { COPY, copyAmount, exactTzs, FOREIGN_PAYER } from "@shared/settlement.js";
import { CHECKOUT, ORDER_CONFIRM } from "@shared/storefrontLabels.js";

/** Unpaid order: shows bank details when paying by transfer, and every payment method that works now. */
export default function PendingPayment({ order, onChanged }) {
  const { showToast } = useToast();
  const [methods, setMethods] = React.useState(null);
  const [payPalClientId, setPayPalClientId] = React.useState(null);
  const [busy, setBusy] = React.useState("");
  const hold = holdState(order);
  // After the hold the products may be gone, so the bank details wait until the customer has checked.
  const instructions = hold === "ended" ? null : order.payment_instructions;
  /** Some of the money is in the bank already. */
  const part = order.part_paid;
  const amount = part?.missing_tzs ?? order.total_tzs;
  const displayCode = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;

  React.useEffect(() => {
    let active = true;
    api
      .get("/api/v1/getPaymentMethodsPublic")
      .then(({ data }) => {
        if (!active) return;
        setMethods(data.payment_methods ?? []);
        setPayPalClientId(data.paypal_client_id ?? null);
      })
      .catch(() => active && setMethods([]));
    return () => {
      active = false;
    };
  }, []);

  // The page may stay open until the products are no longer kept: ask again at that moment.
  React.useEffect(() => {
    const wait = holdEndsIn(order);
    if (wait === null) return undefined;
    const timer = setTimeout(() => onChanged?.(), wait);
    return () => clearTimeout(timer);
  }, [order, onChanged]);

  const pay = async (method, inWindow = false) => {
    setBusy(method);
    try {
      const { data } = await api.post(`/api/v1/orders/${order.id}/pay`, { payment_method: method });
      if (inWindow && data.payment.paypal_order_id) {
        setBusy("");
        return { orderId: order.id, paypalOrderId: data.payment.paypal_order_id };
      }
      if (data.payment.checkout_url) {
        window.location.assign(data.payment.checkout_url);
        return null;
      }
      if (data.payment.switched_from) showToast(ORDER_CONFIRM.switchedToManual);
      else if (hold === "ended") showToast(HOLD.again);
      onChanged?.();
    } catch (err) {
      const msg = err?.response?.data?.error;
      showToast(typeof msg === "string" ? msg : ORDER_CONFIRM.payError, "error");
    }
    setBusy("");
    return null;
  };

  const methodButton = (m) => (
    <button
      key={m.value}
      type="button"
      onClick={() => void pay(m.value)}
      disabled={busy !== ""}
      className={`${instructions ? "btn-outline" : "btn-primary"} w-full py-3 text-sm disabled:opacity-50`}
    >
      {busy === m.value ? "Opening…" : m.label}
    </button>
  );

  const options = (methods ?? []).filter((m) => !(instructions && m.value === order.payment_method));

  const proof = order.payment_method === "manual_transfer" ? <PaymentProof order={order} onSent={() => onChanged?.()} /> : null;
  if (proofWaiting(order)) return proof;

  if (hold === "ended") {
    return (
      <div className="space-y-3 text-left">
        <p className="font-semibold">{HOLD.ended}</p>
        <button type="button" onClick={() => void pay(order.payment_method)} disabled={busy !== ""} className="btn-primary w-full disabled:opacity-50">{busy ? HOLD.checking : HOLD.check}</button>
        {proof}
      </div>
    );
  }

  return (
    <div className="space-y-4 text-left">
      {hold === "kept" ? <p>{HOLD.kept(order)}</p> : null}
      {instructions ? (
        <div
          className="p-4 space-y-3"
          style={{ background: "var(--brand-primary-soft)", borderRadius: "var(--radius-md)" }}
        >
          <p className="font-semibold" style={{ color: "var(--text-primary)" }}>{ORDER_CONFIRM.bankDetailsTitle}</p>
          {part ? <p role="status">{PART_PAID.rest(part)}</p> : null}
          <CopyValue value={copyAmount(amount)} label={COPY.amount}><p className="text-xl font-bold select-all">{exactTzs(amount)}</p></CopyValue>
          {part ? <p className="text-sm">{PART_PAID.fee}</p> : null}
          {displayCode && displayCode !== "TZS" ? <p className="text-sm">About {formatMoneyTzs(amount)}. {FOREIGN_PAYER}</p> : null}
          <p className="text-sm whitespace-pre-line break-words select-all" style={{ color: "var(--text-primary)" }}>{instructions}</p>
          <BankValues instructions={instructions} reference={order.order_number} />
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{ORDER_CONFIRM.bankDetailsNote}</p>
        </div>
      ) : null}
      {instructions ? proof : null}

      {options.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
            {instructions ? ORDER_CONFIRM.chooseAnother : ORDER_CONFIRM.chooseMethod}
          </p>
          {options.map((m) =>
            m.value === "paypal" && payPalClientId ? (
              <PayPalButton key={m.value} clientId={payPalClientId} start={() => pay("paypal", true)} onDone={() => onChanged?.()}>
                {methodButton(m)}
              </PayPalButton>
            ) : (
              methodButton(m)
            )
          )}
        </div>
      ) : methods && !instructions ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>{CHECKOUT.paymentMethodsUnavailable}</p>
      ) : null}
    </div>
  );
}
