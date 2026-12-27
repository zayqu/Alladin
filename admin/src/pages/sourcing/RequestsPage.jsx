import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http";
import FilterChips from "@/components/FilterChips.jsx";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import PrivatePhoto from "@/components/PrivatePhoto.jsx";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { REQUEST_STATE } from "@/utils/requestState.js";
import { amountLine } from "@shared/requests.js";
import { shortTime } from "@shared/messages.js";

const FILTERS = [["", "All"], ["waiting", "To answer"], ["quoted", "Price sent"], ["ordered", "Ordered"], ["closed", "Closed"]].map(([value, label]) => ({ value, label }));

/** What customers ask a price for. Those who wait the longest come first. */
export default function RequestsPage() {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getQuoteRequests", { params: { page, search: search || undefined, status: status || undefined } });
    return paginatedPayload(data.requests);
  }, [search, status]);
  const { items, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({ fetchPage, deps: [search, status], debounceMs: search ? 400 : 0 });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="admin-page-title">Price requests</h1>
        <p className="admin-page-subtitle">Customers tell you what they need. You find it and send a price. They accept it and pay like any order.</p>
      </div>
      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Customer, product or SR number" aria-label="Search requests" className="admin-input w-full sm:max-w-md" />
      <FilterChips label="Show" options={FILTERS} value={status} onChange={setStatus} />
      <div className="admin-card overflow-hidden">
        {items.map((row, n) => {
          const [label, look] = REQUEST_STATE[row.state];
          return (
            <Link key={row.id} to={`/sourcing/requests/${row.id}`} className="flex items-start gap-4 px-4 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
              <PrivatePhoto path={row.photo_id ? `getRequestPhoto/${row.photo_id}` : null} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="break-words font-medium">{row.what}</span><span className={`admin-badge ${look}`}>{label}</span></span>
                <span className="mt-0.5 block text-sm text-zinc-500">{amountLine(row)}, {row.deliver_country}</span>
                <span className="block text-sm text-zinc-500">{row.number} · {row.customer}</span>
              </span>
              <span className="shrink-0 text-sm text-zinc-500">{shortTime(row.waiting_since ?? row.created_at)}</span>
            </Link>
          );
        })}
        {!loading && items.length === 0 ? <p className="p-8 text-center text-zinc-500">{search || status ? "Nothing found" : "No requests yet"}</p> : null}
      </div>
      <InfiniteScrollFooter sentinelRef={sentinelRef} loading={loading} loadingMore={loadingMore} hasMore={hasMore} total={total} count={items.length} />
    </div>
  );
}
