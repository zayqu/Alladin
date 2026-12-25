import React from "react";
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
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Transactions</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Payments recorded on orders (online payments, bank transfers &amp; cash).
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast("CSV export coming soon")}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-300 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowDownTrayIcon className="w-4 h-4" aria-hidden /> Export
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Completed volume</p>
          <p className="text-2xl font-bold text-brand mt-1">
            {formatMoneyTzs(summary?.volume_completed_tzs ?? 0)}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Completed</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{summary?.count_completed ?? 0}</p>
          <p className="text-xs text-zinc-500 mt-1.5">payments</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Pending</p>
          <p className="text-2xl font-bold text-brand mt-1">{summary?.count_pending ?? 0}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Failed / refunded</p>
          <p className="text-2xl font-bold text-red-400 mt-1">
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
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand w-72"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All methods</option>
          <option value="credit_card">Online (card / mobile money)</option>
          <option value="cash">Bank transfer / cash</option>
        </select>
        <input
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          type="date"
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        />
        <input
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          type="date"
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        />
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Payment</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Order</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Method</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Amount</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const glyphMethod = uiMethodFromOrder(p.payment_method, p.provider);
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <ListSerialCell index={i} />
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          PAY-{p.id}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center text-zinc-900 font-bold text-xs shrink-0">
                            {(p.customer_name ?? "?").charAt(0)}
                          </div>
                          <span className="text-zinc-800 dark:text-zinc-200">{p.customer_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-brand">{p.order_number}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <PaymentMethodGlyph method={glyphMethod} className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                          <span className="text-xs text-zinc-600 dark:text-zinc-300">
                            {methodLabel(p.payment_method, p.provider)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatMoneyTzs(p.amount_tzs)}
                      </td>
                      <td className="px-4 py-3 text-zinc-500 text-xs">
                        {p.created_at ? new Date(p.created_at).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3">
                        <Link
                          to={`/payments/transactions/${p.id}`}
                          className="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors inline-flex"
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
