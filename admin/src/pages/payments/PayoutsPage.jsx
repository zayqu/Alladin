import React from "react";
import FilterChips from "@/components/FilterChips.jsx";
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

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "failed", label: "Failed" },
];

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Payouts</h1>
          <p className="admin-page-subtitle">Money you pay out</p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/payments/payouts/add" label="New payout" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="admin-card p-4">
          <p className="admin-stat-label">Paid out (month)</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{formatMoneyTzs(month?.total_paid_out_tzs ?? 0)}</p>
          <p className="text-xs text-zinc-500 mt-1.5">completed payouts</p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Pending</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{formatMoneyTzs(month?.pending_total_tzs ?? 0)}</p>
          <p className="text-xs text-zinc-500 mt-1.5">{month?.pending_count ?? 0} payouts</p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Completed</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{month?.completed_count ?? 0}</p>
          <p className="text-xs text-zinc-500 mt-1.5">this month</p>
        </div>
        <div className="admin-card p-4">
          <p className="admin-stat-label">Next scheduled</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{fmtNextDate}</p>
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
          className="admin-input w-64"
        />
        <FilterChips label="Status" options={STATUS_FILTERS} value={filterStatus} onChange={setFilterStatus} />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="admin-input"
        >
          <option value="">All Types</option>
          <option value="vendor">Vendor</option>
          <option value="staff">Staff</option>
          <option value="refund">Refund</option>
          <option value="commission">Commission</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <ListSerialHeader />
                  <th>Reference</th>
                  <th>Recipient</th>
                  <th>Type</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((payout, i) => (
                  <tr
                    key={payout.id}
                    className=""
                  >
                    <ListSerialCell index={i} />
                    <td>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{payout.reference}</span>
                    </td>
                    <td>
                      <div>
                        <p className="text-zinc-800 dark:text-zinc-200 font-medium">{payout.recipient_name}</p>
                        <p className="text-xs text-zinc-500">{accountHint(payout)}</p>
                      </div>
                    </td>
                    <td>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {TYPE_LABEL[payout.payout_type] ?? payout.payout_type}
                      </span>
                    </td>
                    <td className="text-zinc-600 dark:text-zinc-300 text-xs">
                      {METHOD_LABEL[payout.payout_method] ?? payout.payout_method}
                    </td>
                    <td className="font-semibold text-zinc-900 dark:text-zinc-100">{formatMoneyTzs(payout.amount_tzs)}</td>
                    <td className="text-zinc-500 text-xs">
                      {payout.scheduled_date
                        ? new Date(payout.scheduled_date).toLocaleDateString()
                        : payout.created_at
                          ? new Date(payout.created_at).toLocaleDateString()
                          : "—"}
                    </td>
                    <td>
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
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/payments/payouts/edit/${payout.id}`}
                        onDelete={() => deletePayout(payout.id)}
                        editClassName="admin-icon-btn"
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
