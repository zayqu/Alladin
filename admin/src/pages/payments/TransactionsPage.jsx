import React from "react";
import FilterChips from "@/components/FilterChips.jsx";
import { Link } from "react-router-dom";
import { ArrowDownTrayIcon, EyeIcon, ArrowsRightLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { PaymentMethodGlyph } from "@/ui/iconHelpers.jsx";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";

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
  if (paymentMethod === "selcom" || provider === "selcom") return "Selcom";
  return paymentMethod || provider || "Payment";
};

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const TransactionsPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const [search, setSearch] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState("");
  const [filterMethod, setFilterMethod] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [summary, setSummary] = React.useState(null);

  const filterParams = React.useMemo(
    () => ({
      search: search.trim() || undefined,
      status: filterStatus || undefined,
      payment_method: filterMethod || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [search, filterStatus, filterMethod, dateFrom, dateTo]
  );

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getPayments", {
        params: { ...filterParams, page, per_page: 30 },
      });
      return paginatedPayload(data.payments);
    },
    [filterParams]
  );

  const { items: rows, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [filterParams],
    debounceMs: search ? 350 : 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    const loadSummary = async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getPayments", {
          params: { ...filterParams, page: 1, per_page: 1 },
        });
        if (!cancelled) setSummary(data.summary ?? null);
      } catch (e) {
        if (!cancelled) {
          toast.error(formatApiErrorMessage(e, "Could not load payment summary"));
          setSummary(null);
        }
      }
    };
    const t = setTimeout(loadSummary, search ? 350 : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [filterParams, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Transactions</h1>
          <p className="admin-page-subtitle">
            Payments recorded on orders (online payments, bank transfers &amp; cash).
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast("CSV export coming soon")}
          className="admin-btn-outline"
        >
          <ArrowDownTrayIcon className="w-4 h-4" aria-hidden /> Export
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="admin-card p-4">
          <p className="admin-stat-label">Completed volume</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">
            {formatMoneyTzs(summary?.volume_completed_tzs ?? 0)}
          </p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Completed</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{summary?.count_completed ?? 0}</p>
          <p className="text-xs text-zinc-500 mt-1.5">payments</p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Pending</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{summary?.count_pending ?? 0}</p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Failed / refunded</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">
            {(summary?.count_failed ?? 0)} / {(summary?.count_refunded ?? 0)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          type="text"
          placeholder="Search order #, customer, reference..."
          className="admin-input w-72"
        />
        <FilterChips label="Status" options={STATUS_FILTERS} value={filterStatus} onChange={setFilterStatus} />
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="admin-input"
        >
          <option value="">All methods</option>
          <option value="credit_card">Online (card / mobile money)</option>
          <option value="cash">Bank transfer / cash</option>
        </select>
        <input
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          type="date"
          className="admin-input"
        />
        <input
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          type="date"
          className="admin-input"
        />
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <ListSerialHeader />
                  <th>Payment</th>
                  <th>Customer</th>
                  <th>Order</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const glyphMethod = uiMethodFromOrder(p.payment_method, p.provider);
                  return (
                    <tr
                      key={p.id}
                      className=""
                    >
                      <ListSerialCell index={i} />
                      <td>
                        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          PAY-{p.id}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center text-zinc-900 font-bold text-xs shrink-0">
                            {(p.customer_name ?? "?").charAt(0)}
                          </div>
                          <span className="text-zinc-800 dark:text-zinc-200">{p.customer_name}</span>
                        </div>
                      </td>
                      <td className="font-mono text-xs text-brand">{p.order_number}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <PaymentMethodGlyph method={glyphMethod} className="w-5 h-5" />
                          <span className="text-xs text-zinc-600 dark:text-zinc-300">
                            {methodLabel(p.payment_method, p.provider)}
                          </span>
                        </div>
                      </td>
                      <td className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatMoneyTzs(p.amount_tzs)}
                      </td>
                      <td className="text-zinc-500 text-xs">
                        {p.created_at ? new Date(p.created_at).toLocaleString() : "—"}
                      </td>
                      <td>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            p.status === "completed"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : p.status === "pending"
                                ? "bg-brand/15 text-brand"
                                : p.status === "failed"
                                  ? "bg-red-500/15 text-red-400"
                                  : "bg-zinc-100 dark:bg-zinc-500/20 text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/payments/transactions/${p.id}`}
                          className="admin-icon-btn"
                        >
                          <EyeIcon className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={rows.length}
              total={total}
              empty={rows.length === 0}
            />
          </>
        )}
        {!loading && rows.length === 0 && (
          <div className="text-center py-12">
            <ArrowsRightLeftIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No payments yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionsPage;
