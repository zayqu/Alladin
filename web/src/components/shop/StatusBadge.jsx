const ORDER_STATUS = {
  pending: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400",
  pending_payment: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  awaiting_fulfillment: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  processing: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  shipped: "bg-purple-500/15 text-purple-700 dark:text-purple-400",
  delivered: "bg-green-500/15 text-green-700 dark:text-green-400",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-400",
};

const PAYMENT_STATUS = {
  unpaid: "bg-red-500/15 text-red-700 dark:text-red-400",
  paid: "bg-green-500/15 text-green-700 dark:text-green-400",
  refunded: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400",
};

const LABELS = { pending_payment: "Waiting for payment", awaiting_fulfillment: "Preparing", processing: "Preparing", unpaid: "Not paid" };

function Badge({ status, map, fallback = "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400" }) {
  const words = status?.replace(/_/g, " ") ?? "—";
  const label = LABELS[status] ?? words.charAt(0).toUpperCase() + words.slice(1);
  const cls = map[status] ?? fallback;
  return (
    <span className={`text-xs font-semibold whitespace-nowrap px-2.5 py-1 rounded-full ${cls}`}>
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }) {
  return <Badge status={status} map={ORDER_STATUS} />;
}

export function PaymentStatusBadge({ status }) {
  return <Badge status={status} map={PAYMENT_STATUS} />;
}
