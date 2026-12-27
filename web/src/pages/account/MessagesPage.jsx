import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useUnreadStore } from "@/stores/unreadStore.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import Conversation from "@/components/shop/Conversation.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { CHAT, previewText, shortTime } from "@shared/messages.js";

/** All conversations of the customer. On a wide screen the open one stands beside the list, on a phone it takes the page. */
const MessagesPage = () => {
  usePageHead(CHAT.title, { noindex: true });
  const { topic } = useParams();
  const [params] = useSearchParams();
  const unread = useUnreadStore((s) => s.unread);
  const [rows, setRows] = React.useState(null);
  const [failed, setFailed] = React.useState(false);

  const load = React.useCallback(() => {
    api.get("/api/v1/customer/getConversations", { timeout: 15_000 })
      .then(({ data }) => { setRows(data.conversations); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);
  // Again when another one is opened and when something new was read.
  React.useEffect(load, [load, topic, unread]);

  const known = topic === undefined || topic === "general" || /^(request-)?\d{1,12}$/.test(topic) ? topic : "general";
  const open = rows?.find((row) => row.topic === known);
  const name = (row) => (row.topic === "general" ? CHAT.general : row.request_number ? CHAT.request(row.request_number) : CHAT.order(row.order_number));
  const asked = known?.startsWith("request-");
  const list = rows ?? [];

  return (
    <AccountShell title={CHAT.title} bare={known !== undefined}>
      {rows === null && !known ? (failed ? (
        <div className="space-y-4 py-16 text-center">
          <p className="font-semibold">{CHAT.loadFailed}</p>
          <button type="button" className="btn-primary" onClick={load}>{CHAT.retry}</button>
        </div>
      ) : <PageSpinner />) : list.length === 0 && !known ? (
        <div className="mx-auto max-w-sm space-y-4 py-16 text-center">
          <ChatBubbleLeftEllipsisIcon className="mx-auto h-12 w-12" style={{ color: "var(--text-muted)" }} aria-hidden />
          <p className="text-lg font-semibold">{CHAT.emptyTitle}</p>
          <p style={{ color: "var(--text-secondary)" }}>{CHAT.emptyBody}</p>
          <WriteToUs className="btn-primary w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div className={known ? "hidden lg:block" : ""}>
            <nav className="store-group" aria-label={CHAT.title}>
              {list.map((row) => (
                <Link key={row.topic} to={`/account/messages/${row.topic}`} aria-current={row.topic === known ? "page" : undefined} className="store-group__row !items-start !py-4" style={row.topic === known ? { background: "var(--brand-primary-soft)" } : undefined}>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-semibold">{name(row)}</span>
                      <span className="shrink-0 text-sm" style={{ color: "var(--text-muted)" }}>{shortTime(row.last_message_at)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={`min-w-0 flex-1 truncate text-sm ${row.unread ? "font-semibold" : ""}`} style={{ color: row.unread ? "var(--text-primary)" : "var(--text-secondary)" }}>{previewText(row)}</span>
                      {row.unread ? <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-semibold" style={{ background: "var(--brand-primary)", color: "var(--btn-on-primary)" }} aria-label={`${row.unread} new`}>{row.unread}</span> : null}
                    </span>
                  </span>
                </Link>
              ))}
            </nav>
            {list.some((row) => row.topic === "general") || known === "general" ? null : <WriteToUs className="btn-soft mt-4 w-full" />}
          </div>

          {known ? (
            <section className="flex h-[calc(100dvh-13.5rem)] min-h-[20rem] flex-col lg:h-[40rem]" style={{ background: "var(--bg-elevated)", borderRadius: "var(--radius-lg)" }}>
              <header className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
                <div className="flex min-w-0 items-center gap-3">
                  <Link to="/account/messages" className="py-1 lg:hidden" aria-label="All messages">‹ Back</Link>
                  <h2 className="truncate font-semibold">{known === "general" ? CHAT.general : open ? name(open) : asked ? "Your price request" : "Your order"}</h2>
                </div>
                {known === "general" ? null : <Link to={asked ? `/account/requests/${known.slice(8)}` : `/account/orders/${known}`} className="shrink-0 py-1 text-sm font-semibold underline underline-offset-4">{asked ? "Open the request" : "Open the order"}</Link>}
              </header>
              <Conversation key={known} topic={known} product={params.get("product") ?? undefined} />
            </section>
          ) : (
            <div className="hidden items-center justify-center lg:flex" style={{ color: "var(--text-muted)" }}>Choose a conversation</div>
          )}
        </div>
      )}
    </AccountShell>
  );
};

export default MessagesPage;
