import React from "react";
import { RocketLaunchIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";

const SUBMENU = "mkt-campaigns";

const TABS = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Active", value: "active" },
  { label: "Paused", value: "paused" },
  { label: "Ended", value: "ended" },
];

function statusTone(s) {
  switch (String(s || "").toLowerCase()) {
    case "active":
      return "text-emerald-400";
    case "scheduled":
      return "text-blue-400";
    case "draft":
      return "text-zinc-400";
    case "paused":
      return "text-brand";
    case "ended":
      return "text-zinc-600";
    default:
      return "text-zinc-400";
  }
}

export default function CampaignsPage() {
  const [tab, setTab] = React.useState("all");
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getCampaigns", { params: { page, per_page: 30 } });
    return paginatedPayload(data.campaigns);
  }, []);

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const filtered =
    tab === "all" ? rows : rows.filter((c) => String(c.status || "").toLowerCase() === tab);

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(filtered);

  const deleteCampaign = async (id) => {
    const ok = await confirm({
      title: "Delete this campaign?",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCampaign/${id}`);
      toast.success("Campaign deleted");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "campaign" : "campaigns"}`;
    const confirmed = await confirm({ title: `Delete ${label}?`, confirmLabel: `Delete ${label}` });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteCampaignsBatch", { campaign_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected campaigns. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  const counts = React.useMemo(() => {
    const c = { all: rows.length };
    for (const r of rows) {
      const key = String(r.status || "").toLowerCase();
      if (key) c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [rows]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Campaigns</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Operational campaigns (discount / coupon linkage on the backend)
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/marketing/campaigns/add" label="New campaign" />
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.value
                ? "bg-brand text-neutral-950"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700"
            }`}
          >
            {t.label}
            <span className="ml-1 opacity-75">({t.value === "all" ? counts.all : counts[t.value] ?? 0})</span>
          </button>
        ))}
      </div>

      {canDelete && selected.length > 0 && (
        <button
          type="button"
          onClick={handleBulkDelete}
          disabled={deleting || loading}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
        >
          Delete selected ({selected.length})
        </button>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {canDelete && filtered.length > 0 && (
              <label className="flex items-center gap-2 px-5 pt-4 text-xs text-zinc-500">
                <input
                  type="checkbox"
                  aria-label={`Select ${loadedIds.length} loaded campaigns`}
                  checked={allLoadedSelected}
                  onChange={(event) => toggleAll(event.target.checked)}
                  disabled={deleting || loadedIds.length === 0}
                />
                Select all loaded
              </label>
            )}
            <div className="space-y-3 p-4">
              {filtered.map((c, i) => (
                <div
                  key={c.id}
                  className="relative bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex gap-4 items-start"
                >
                  {canDelete ? (
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.name}`}
                      checked={selected.includes(c.id)}
                      disabled={deleting || isMaxed(c.id)}
                      onChange={(event) => toggleOne(c.id, event.target.checked)}
                      className="absolute top-3 left-3 z-10"
                    />
                  ) : (
                    <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                      {i + 1}
                    </span>
                  )}
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0 ml-6">
                    <RocketLaunchIcon className="w-5 h-5 text-brand" aria-hidden />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{c.name}</h3>
                      <span className={`text-xs uppercase font-semibold ${statusTone(c.status)}`}>{c.status}</span>
                    </div>
                    {c.description ? (
                      <p className="text-sm text-zinc-500 mt-2 line-clamp-2">{c.description}</p>
                    ) : null}
                    <p className="text-xs text-zinc-600 mt-2 font-mono">slug: {c.slug}</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      {c.starts_at || c.ends_at
                        ? `${c.starts_at ? String(c.starts_at).slice(0, 10) : "?"}${
                            c.ends_at ? " → " + String(c.ends_at).slice(0, 10) : ""
                          }`
                        : "No schedule"}
                    </p>
                  </div>
                  <RowSubmenuActions
                    submenu={SUBMENU}
                    editTo={`/marketing/campaigns/edit/${c.id}`}
                    onDelete={deleting ? undefined : () => void deleteCampaign(c.id)}
                    editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors"
                  />
                </div>
              ))}
            </div>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={rows.length}
              total={total}
              empty={filtered.length === 0}
            />
          </>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-16">
            <RocketLaunchIcon className="w-12 h-12 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No campaigns in this filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
