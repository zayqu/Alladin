import React from "react";
import { Link } from "react-router-dom";
import { ChevronRightIcon, ClipboardDocumentListIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useToast } from "@/hooks/toast.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PrivatePhoto from "@/components/shop/PrivatePhoto.jsx";
import { RequestProblem, RequestStateLine } from "@/components/shop/RequestParts.jsx";
import { REQUESTS, REQUEST_GROUPS, amountLine, inGroup } from "@shared/requests.js";
import { NOTICES } from "@shared/notices.js";

/** Everything this customer asked a price for. */
export default function RequestsPage() {
  usePageHead(REQUESTS.title, { noindex: true });
  const { showToast } = useToast();
  const [rows, setRows] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const [group, setGroup] = React.useState("");
  /** False, true when older ones exist, or "busy" while they come. */
  const [more, setMore] = React.useState(false);
  const load = React.useCallback(() => {
    api.get("/api/v1/customer/getQuoteRequests", { timeout: 15_000 })
      .then(({ data }) => { setRows(data.requests); setMore(Boolean(data.more)); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);
  React.useEffect(load, [load]);
  const older = () => {
    setMore("busy");
    api.get("/api/v1/customer/getQuoteRequests", { params: { before: rows.at(-1).id }, timeout: 15_000 })
      .then(({ data }) => { setRows((now) => [...now, ...data.requests]); setMore(Boolean(data.more)); })
      .catch(() => { setMore(true); showToast(REQUESTS.loadFailed, "error"); });
  };
  const shown = (rows ?? []).filter((row) => inGroup(row, group));

  return (
    <AccountShell title={REQUESTS.title}>
      {rows === null ? <RequestProblem status={failed ? "failed" : "loading"} onRetry={load} /> : rows.length === 0 ? (
        <div className="mx-auto max-w-sm space-y-4 py-16 text-center">
          <ClipboardDocumentListIcon className="mx-auto h-12 w-12" style={{ color: "var(--text-muted)" }} aria-hidden />
          <p className="text-lg font-semibold">{REQUESTS.emptyTitle}</p>
          <p style={{ color: "var(--text-secondary)" }}>{REQUESTS.emptyBody}</p>
          <Link to="/account/requests/new" className="btn-primary block w-full">{REQUESTS.ask}</Link>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Show requests">
              {REQUEST_GROUPS.map(([value, label]) => <button key={value} type="button" className="store-chip" aria-pressed={group === value} onClick={() => setGroup(value)}>{label}</button>)}
            </div>
            <Link to="/account/requests/new" className="btn-primary w-full text-center sm:w-auto">{REQUESTS.ask}</Link>
          </div>
          {shown.length === 0 ? <p className="py-16 text-center" style={{ color: "var(--text-secondary)" }}>{REQUESTS.emptyGroup}</p> : (
            <div className="store-group">
              {shown.map((row) => (
                <Link key={row.id} to={`/account/requests/${row.id}`} className="store-group__row !items-start !py-4">
                  <PrivatePhoto path={row.photo_id ? `getRequestPhoto/${row.photo_id}` : null} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold">{row.what}</span>
                    <span className="mt-0.5 block text-sm" style={{ color: "var(--text-muted)" }}>{row.number} · {amountLine(row)}</span>
                    <RequestStateLine row={row} />
                  </span>
                  <ChevronRightIcon className="mt-1 h-5 w-5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden />
                </Link>
              ))}
            </div>
          )}
          {more ? <button type="button" disabled={more === "busy"} onClick={older} className="btn-outline mt-5 w-full disabled:opacity-60">{NOTICES.older}</button> : null}
        </>
      )}
    </AccountShell>
  );
}
