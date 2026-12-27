import React from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/api/http";
import CustomerConversation from "@/components/CustomerConversation.jsx";
import FilterChips from "@/components/FilterChips.jsx";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { usePermissionStore } from "@/stores/permissionStore.js";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { previewText, shortTime } from "@shared/messages.js";

/** Everything customers wrote. Those who wait for an answer come first. On a phone one conversation fills the page. */
export default function MessagesPage() {
  const { key } = useParams();
  const [search, setSearch] = React.useState("");
  const [waiting, setWaiting] = React.useState("");
  const canEdit = usePermissionStore((s) => s.can("cus-messages", "edit"));

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getConversations", { params: { page, search: search || undefined, waiting: waiting || undefined } });
    return paginatedPayload(data.conversations);
  }, [search, waiting]);
  const { items, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({ fetchPage, deps: [search, waiting], debounceMs: search ? 400 : 0 });

  return (
    <div className="space-y-5">
      <div className={key ? "hidden lg:block" : ""}>
        <h1 className="admin-page-title">Messages</h1>
        <p className="admin-page-subtitle">Customers write from their account. They get an email when you answer.</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className={`space-y-3 ${key ? "hidden lg:block" : ""}`}>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Customer or order number" aria-label="Search messages" className="admin-input w-full" />
          <FilterChips label="Show" options={[{ value: "", label: "All" }, { value: "1", label: "To answer" }]} value={waiting} onChange={setWaiting} />
          <div className="admin-card overflow-hidden" role="navigation" aria-label="Conversations">
            {items.map((row, n) => (
              <Link key={row.id} to={`/customers/messages/${row.key}`} aria-current={row.key === key ? "page" : undefined} className={`block px-4 py-3 ${row.key === key ? "bg-zinc-100 dark:bg-zinc-800" : ""}`} style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium">{row.customer}</span>
                  <span className="shrink-0 text-sm text-zinc-500">{shortTime(row.last_message_at)}</span>
                </span>
                <span className="block truncate text-sm text-zinc-500">{row.order_number ?? (row.request_number ? `Price request ${row.request_number}` : "General question")}</span>
                <span className="mt-1 flex items-center justify-between gap-3">
                  <span className={`min-w-0 truncate text-sm ${row.unread ? "font-medium" : "text-zinc-600 dark:text-zinc-300"}`}>{previewText(row)}</span>
                  {row.needs_answer ? <span className="admin-badge is-wait shrink-0">{row.unread ? `${row.unread} new` : "To answer"}</span> : null}
                </span>
              </Link>
            ))}
            {!loading && items.length === 0 ? <p className="p-6 text-center text-zinc-500">{search || waiting ? "Nothing found" : "No messages yet"}</p> : null}
          </div>
          <InfiniteScrollFooter sentinelRef={sentinelRef} loading={loading} loadingMore={loadingMore} hasMore={hasMore} total={total} count={items.length} />
        </div>
        {key ? (
          <div className="space-y-3">
            <Link to="/customers/messages" className="inline-block py-1 font-medium lg:hidden">‹ All messages</Link>
            <section className="admin-card flex h-[calc(100dvh-12rem)] min-h-[26rem] flex-col lg:h-[calc(100dvh-13rem)]">
              <CustomerConversation key={key} name={key} canEdit={canEdit} onChanged={refresh} />
            </section>
          </div>
        ) : <p className="hidden py-24 text-center text-zinc-500 lg:block">Choose a conversation</p>}
      </div>
    </div>
  );
}
