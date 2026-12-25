import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { PaymentMethodGlyph } from "@/ui/iconHelpers.jsx";
import { confirm } from "@/hooks/confirm.js";

const uiMethodFromOrder = (paymentMethod, provider) => {
  if (["azampay", "paypal"].includes(paymentMethod) || ["azampay", "paypal"].includes(provider)) return "credit_card";
  if (paymentMethod === "selcom" || provider === "selcom") return "credit_card";
  if (
    paymentMethod === "cash_on_delivery" ||
    provider === "cash_on_delivery" ||
    paymentMethod === "manual_transfer" ||
    provider === "manual_transfer"
  ) {
    return "cash";
  }
  return "credit_card";
};

const methodLabel = (paymentMethod, provider) => {
  if (paymentMethod === "cash_on_delivery" || provider === "cash_on_delivery") return "Cash on delivery";
  if (paymentMethod === "manual_transfer" || provider === "manual_transfer") return "Manual transfer (M-Pesa / bank)";
  if (paymentMethod === "azampay" || provider === "azampay") return "AzamPay";
  if (paymentMethod === "paypal" || provider === "paypal") return "PayPal";
  if (paymentMethod === "selcom" || provider === "selcom") return "Selcom (card)";
  return paymentMethod || provider || "Payment";
};

const TransactionDetailPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getPayment/${id}`);
        if (!cancel) setPayment(data.payment ?? null);
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load payment"));
        navigate("/payments/transactions");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id, navigate]);

  const initiateRefund = async () => {
    const ok = await confirm({
      title: "Mark this payment refunded?",
      message: "Sets payment status to refunded and moves the parent order to refunded.",
      confirmLabel: "Refund",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await api.post(`/api/v1/admin/refundPayment/${id}`);
      toast.success("Marked refunded");
      navigate("/payments/transactions");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Refund failed"));
    }
  };

  if (loading || !payment) {
    return (
      <div className="p-6 flex justify-center pt-24">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const glyphMethod = uiMethodFromOrder(payment.payment_method, payment.provider);
  const canRefund = payment.status !== "refunded";

  const gatewayError = (() => {
    try {
      const raw = typeof payment.raw_payload === "string" ? JSON.parse(payment.raw_payload) : payment.raw_payload;
      return payment.status === "pending" && !payment.external_reference ? (raw?.last_error?.message ?? "") : "";
    } catch {
      return "";
    }
  })();

  const payloadSnippet = (() => {
    try {
      const raw = payment.raw_payload;
      const str = typeof raw === "string" ? raw : JSON.stringify(raw ?? {}, null, 2);
      return str.length > 1200 ? `${str.slice(0, 1200)}…` : str;
    } catch {
      return "";
    }
  })();

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/transactions"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Payment detail</h1>
          <p className="text-sm text-zinc-500 font-mono mt-0.5">PAY-{payment.id}</p>
        </div>
        <span
          className={`px-3 py-1.5 rounded-full text-sm font-medium ${
            payment.status === "completed"
              ? "bg-emerald-500/15 text-emerald-400"
              : payment.status === "pending"
                ? "bg-brand/15 text-brand"
                : payment.status === "failed"
                  ? "bg-red-500/15 text-red-400"
                  : "bg-zinc-100 dark:bg-zinc-500/20 text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {payment.status}
        </span>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center">
        <p className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Amount</p>
        <p className="text-5xl font-bold text-brand">{formatMoneyTzs(payment.amount_tzs)}</p>
        <p className="text-sm text-zinc-500 mt-2">
          {payment.created_at ? new Date(payment.created_at).toLocaleString() : ""}
        </p>
      </div>

      {gatewayError ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <p className="text-sm font-semibold text-red-400">The customer could not reach the payment page</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-1">{gatewayError}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
            Payment
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-4 py-2 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-zinc-500">Provider</span>
              <span className="text-zinc-800 dark:text-zinc-200">{payment.provider}</span>
            </div>
            <div className="flex justify-between gap-4 py-2 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-zinc-500">Method</span>
              <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                <PaymentMethodGlyph method={glyphMethod} className="w-4 h-4 text-zinc-500" />
                {methodLabel(payment.payment_method, payment.provider)}
              </span>
            </div>
            <div className="flex justify-between gap-4 py-2 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-zinc-500">External ref</span>
              <span className="font-mono text-xs text-zinc-500 break-all text-right">
                {payment.external_reference ?? "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
            Customer &amp; order
          </h2>
          <div className="flex items-center gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center text-zinc-900 font-bold">
              {(payment.customer_name ?? "?").charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{payment.customer_name}</p>
              <p className="text-xs text-zinc-500">{payment.customer_email ?? "—"}</p>
              <p className="text-xs text-zinc-500">{payment.customer_phone ?? ""}</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Order</span>
              <Link
                to={`/orders/view/${payment.order_id}`}
                className="font-mono text-brand hover:text-brand/80"
              >
                {payment.order_number}
              </Link>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Order total</span>
              <span className="font-semibold">{formatMoneyTzs(payment.order_total_tzs)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span>{formatMoneyTzs(payment.subtotal_tzs)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Shipping</span>
              <span>{formatMoneyTzs(payment.shipping_fee_tzs)}</span>
            </div>
          </div>
        </div>
      </div>

      {payloadSnippet ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-2">
          <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
            Gateway payload (debug)
          </h2>
          <pre className="text-xs text-zinc-500 whitespace-pre-wrap max-h-48 overflow-auto bg-zinc-950/40 p-3 rounded-lg border border-zinc-800">
            {payloadSnippet}
          </pre>
        </div>
      ) : null}

      <div className="flex items-center gap-3 justify-end">
        <Link
          to="/payments/transactions"
          className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
        >
          Back
        </Link>
        {canRefund ? (
          <button
            type="button"
            onClick={() => void initiateRefund()}
            className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
          >
            Mark refunded
          </button>
        ) : null}
      </div>
    </div>
  );
};

export default TransactionDetailPage;
