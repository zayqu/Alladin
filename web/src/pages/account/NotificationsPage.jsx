import React from "react";
import { Link } from "react-router-dom";
import { BellIcon, ChatBubbleLeftEllipsisIcon, ChevronRightIcon, CubeIcon, TagIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useUnreadStore } from "@/stores/unreadStore.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import { shortTime } from "@shared/messages.js";
import { NOTICES, NOTICE_GROUPS, mergeOlder, newestNotice, noticePath, noticeRows, noticeSections } from "@shared/notices.js";

const ICON = { orders: CubeIcon, requests: TagIcon, messages: ChatBubbleLeftEllipsisIcon };

/** Everything that happened, with what still needs an answer first. */
export default function NotificationsPage() {
  usePageHead(NOTICES.title, { noindex: true });
  const [data, setData] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const [group, setGroup] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    api.get("/api/v1/customer/getNotices", { timeout: 15_000 })
      .then(({ data: fresh }) => {
        setData(fresh);
        setFailed(false);
        const newest = newestNotice(fresh);
        // They were on the screen now; the dots stay until the next visit.
        if (newest && fresh.notices.some((n) => n.new)) api.post("/api/v1/customer/readNotices", { id: newest }).then(() => useUnreadStore.getState().check()).catch(() => {});
      })
      .catch(() => setFailed(true));
  }, []);
  React.useEffect(load, [load]);

  const older = async () => {
    setBusy(true);
    try {
      const { data: more } = await api.get("/api/v1/customer/getNotices", { params: { before: data.notices.at(-1).id }, timeout: 15_000 });
      setData((now) => mergeOlder(now, more));
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  const rows = noticeRows(data);
  const sections = noticeSections(rows, group);
  const muted = { color: "var(--text-secondary)" };

  return (
    <AccountShell title={NOTICES.title}>
      {data === null ? (failed ? (
        <div className="space-y-4 py-16 text-center"><p className="font-semibold">{NOTICES.loadFailed}</p><button type="button" className="btn-primary" onClick={load}>{NOTICES.retry}</button></div>
      ) : <PageSpinner />) : (
        <div className="max-w-3xl">
          {failed ? <StoreNotice className="mb-5" action={<button type="button" className="btn-outline" onClick={load}>{NOTICES.retry}</button>}>{NOTICES.loadFailed}</StoreNotice> : null}
          {rows.length === 0 ? (
            <div className="mx-auto max-w-sm space-y-3 py-16 text-center">
              <BellIcon className="mx-auto h-12 w-12" style={{ color: "var(--text-muted)" }} aria-hidden />
              <p className="text-lg font-semibold">{NOTICES.emptyTitle}</p>
              <p style={muted}>{NOTICES.emptyBody}</p>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Show notifications">
                {NOTICE_GROUPS.map(([value, label]) => <button key={value} type="button" className="store-chip" aria-pressed={group === value} onClick={() => setGroup(value)}>{label}</button>)}
              </div>
              {sections.length === 0 ? <p className="py-16 text-center" style={muted}>{NOTICES.emptyGroup}</p> : sections.map((section) => (
                <section key={section.title} className="mb-8">
                  <h2 className="mb-3 text-lg font-semibold">{section.title}</h2>
                  <div className="store-group">
                    {section.data.map((row) => {
                      const Icon = ICON[row.group];
                      return (
                        <Link key={row.key} to={noticePath(row.target)} className="store-group__row !items-start !py-4">
                          <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-3">
                              <span className={`min-w-0 break-words ${row.new ? "font-semibold" : ""}`}>{row.title}</span>
                              <span className="flex shrink-0 items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>{shortTime(row.created_at)}{row.new ? <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--brand-primary)" }}><span className="sr-only">{NOTICES.newLabel}</span></span> : null}</span>
                            </span>
                            <span className="mt-0.5 block break-words text-sm" style={muted}>{[row.about, row.body].filter(Boolean).join(" · ")}</span>
                            {row.changed ? <span className="mt-1 block text-sm" style={muted}>{row.changed}</span> : null}
                            {row.action ? <span className="mt-1.5 block font-semibold underline underline-offset-4">{row.action}</span> : null}
                          </span>
                          <ChevronRightIcon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
              {data.more ? <button type="button" disabled={busy} onClick={() => void older()} className="btn-outline w-full disabled:opacity-60">{NOTICES.older}</button> : null}
            </>
          )}
          <Link to="/account/notifications/settings" className="mt-8 inline-block py-1 font-semibold underline underline-offset-4">{NOTICES.settings}</Link>
        </div>
      )}
    </AccountShell>
  );
}
