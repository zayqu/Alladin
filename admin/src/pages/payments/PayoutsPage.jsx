import React from "react";
import { BanknotesIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";

const SUBMENU = "pay-payouts";

const METHOD_LABEL = {
  bank_transfer: "Bank Transfer",
  swift: "SWIFT / Wire",
  paypal: "PayPal",
  mpesa: "M-Pesa",
  cash: "Cash",
};

const TYPE_LABEL = {
  vendor: "Vendor",
  staff: "Staff",
  refund: "Refund",
  commission: "Commission",
  other: "Other",
};

function accountHint(row) {
  if (!row.bank_meta) return METHOD_LABEL[row.payout_method] ?? row.payout_method;
  try {
    const m = typeof row.bank_meta === "string" ? JSON.parse(row.bank_meta) : row.bank_meta;
    if (m?.bank_name || m?.account_number) {
      return `${m.bank_name ?? ""}${m.bank_name && m.account_number ? " · " : ""}${m.account_number ? `•••• ${String(m.account_number).slice(-4)}` : ""}`;
    }
  } catch {
    /* ignore */
  }
  return METHOD_LABEL[row.payout_method] ?? row.payout_method;
}

export default function PayoutsPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const [search, setSearch] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState("");
  const [filterType, setFilterType] = React.useState("");
  const [summary, setSummary] = React.useState(null);

  const filterParams = React.useMemo(
    () => ({
      search: search.trim() || undefined,
      status: filterStatus || undefined,
      payout_type: filterType || undefined,
    }),
    [search, filterStatus, filterType]
  );

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getPayouts", {
        params: { ...filterParams, page, per_page: 30 },
      });
      return paginatedPayload(data.payouts);
    },
    [filterParams]
  );

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [filterParams],
    debounceMs: search ? 350 : 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    const loadSummary = async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getPayouts", {
          params: { ...filterParams, page: 1, per_page: 1 },
        });
        if (!cancelled) setSummary(data.summary ?? null);
      } catch {
        if (!cancelled) setSummary(null);
      }
    };
    const t = setTimeout(loadSummary, search ? 350 : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [filterParams, search]);

  const month = summary?.this_month;
  const fmtNextDate = month?.next_scheduled_date
    ? new Date(month.next_scheduled_date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "—";

  const deletePayout = async (id) => {
    const ok = await confirm({
      title: "Delete this payout record?",
      message: "This removes the payout row from admin history.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deletePayout/${id}`);
      toast.success("Payout deleted");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete payout"));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Payouts</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Track outgoing payments (stored in TZS)</p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/payments/payouts/add" label="New payout" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Paid out (month)</p>
          <p className="text-2xl font-bold text-brand mt-1">{formatMoneyTzs(month?.total_paid_out_tzs ?? 0)}</p>
          <p className="text-xs text-zinc-500 mt-1.5">completed payouts</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Pending</p>
          <p className="text-2xl font-bold text-orange-400 mt-1">{formatMoneyTzs(month?.pending_total_tzs ?? 0)}</p>
          <p className="text-xs text-zinc-500 mt-1.5">{month?.pending_count ?? 0} payouts</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Completed</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{month?.completed_count ?? 0}</p>
          <p className="text-xs text-zinc-500 mt-1.5">this month</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Next scheduled</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">{fmtNextDate}</p>
          <p className="text-xs text-zinc-500 mt-1.5">
            {month?.next_pending_amount_tzs != null ? formatMoneyTzs(month.next_pending_amount_tzs) : "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          type="text"
          placeholder="Search recipient or reference..."
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand w-64"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All Types</option>
          <option value="vendor">Vendor</option>
          <option value="staff">Staff</option>
          <option value="refund">Refund</option>
          <option value="commission">Commission</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Reference</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Recipient</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Type</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Method</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Amount</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((payout, i) => (
                  <tr
                    key={payout.id}
                    className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{payout.reference}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-zinc-800 dark:text-zinc-200 font-medium">{payout.recipient_name}</p>
                        <p className="text-xs text-zinc-500">{accountHint(payout)}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {TYPE_LABEL[payout.payout_type] ?? payout.payout_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300 text-xs">
                      {METHOD_LABEL[payout.payout_method] ?? payout.payout_method}
                    </td>
                    <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">{formatMoneyTzs(payout.amount_tzs)}</td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">
                      {payout.scheduled_date
                        ? new Date(payout.scheduled_date).toLocaleDateString()
                        : payout.created_at
                          ? new Date(payout.created_at).toLocaleDateString()
                          : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          payout.status === "completed"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : payout.status === "pending"
                              ? "bg-brand/15 text-brand"
                              : payout.status === "processing"
                                ? "bg-blue-500/15 text-blue-400"
                                : "bg-red-500/15 text-red-400"
                        }`}
                      >
                        {payout.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/payments/payouts/edit/${payout.id}`}
                        onDelete={() => deletePayout(payout.id)}
                        editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors"
                      />
                    </td>
                  </tr>
                ))}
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
            <BanknotesIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No payouts found</p>
          </div>
        )}
      </div>
    </div>
  );
}
