import React from "react";
import { Link } from "react-router-dom";
import { TrashIcon, CheckCircleIcon, StarIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import PermissionGate from "@/components/PermissionGate.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";

const SUBMENU = "cus-reviews";

const ReviewsPage = () => {
  const [filter, setFilter] = React.useState("all");
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(
    async (page) => {
      const params = { page, per_page: 30 };
      if (filter === "pending") params.approved = 0;
      if (filter === "approved") params.approved = 1;
      const { data } = await api.get("/api/v1/admin/getReviews", { params });
      return paginatedPayload(data.reviews);
    },
    [filter]
  );

  const { items: reviews, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [filter],
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(reviews);

  const handleApprove = async (id) => {
    try {
      await api.post(`/api/v1/admin/approveReview/${id}`);
      toast.success("Review approved");
      refresh();
    } catch {
      toast.error("Failed to approve review");
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this review?",
      message: "This removes the review from the storefront permanently.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteReview/${id}`);
      toast.success("Review deleted");
      removeId(id);
      refresh();
    } catch {
      toast.error("Failed to delete review");
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "review" : "reviews"}`;
    const confirmed = await confirm({
      title: `Delete ${label}?`,
      message: "This removes the reviews from the storefront permanently.",
      confirmLabel: `Delete ${label}`,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteReviewsBatch", { review_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected reviews. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  const renderStars = (rating) => (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) =>
        i < rating ? (
          <StarSolidIcon key={i} className="w-4 h-4 text-brand" />
        ) : (
          <StarIcon key={i} className="w-4 h-4 text-zinc-300 dark:text-zinc-600" />
        )
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Product Reviews</h1>
          <p className="text-sm text-zinc-500 mt-1">Moderate customer reviews</p>
        </div>
        <div className="flex gap-2">
          {["all", "pending", "approved"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === f ? "bg-brand text-neutral-950" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200"}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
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
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {canDelete && reviews.length > 0 && (
              <label className="flex items-center gap-2 px-5 pt-4 text-xs text-zinc-500">
                <input
                  type="checkbox"
                  aria-label={`Select ${loadedIds.length} loaded reviews`}
                  checked={allLoadedSelected}
                  onChange={(event) => toggleAll(event.target.checked)}
                  disabled={deleting || loadedIds.length === 0}
                />
                Select all loaded
              </label>
            )}
            <div className="space-y-4 p-4">
              {reviews.map((r, i) => (
                <div key={r.id} className="relative bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
                  {canDelete ? (
                    <input
                      type="checkbox"
                      aria-label={`Select review by ${r.customer_name}`}
                      checked={selected.includes(r.id)}
                      disabled={deleting || isMaxed(r.id)}
                      onChange={(event) => toggleOne(r.id, event.target.checked)}
                      className="absolute top-3 left-3 z-10"
                    />
                  ) : (
                    <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                      {i + 1}
                    </span>
                  )}
                  <div className="flex items-start justify-between pl-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.customer_name}</span>
                        {renderStars(r.rating)}
                        {!r.is_approved && (
                          <span className="px-2 py-0.5 bg-brand/15 text-brand rounded-full text-xs font-medium">Pending</span>
                        )}
                        {r.is_approved && (
                          <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-400 rounded-full text-xs font-medium">Approved</span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">on <span className="text-zinc-500 font-medium">{r.product_name}</span> · {new Date(r.created_at).toLocaleDateString()}</p>
                      {r.title && <p className="font-medium text-zinc-800 dark:text-zinc-200 text-sm">{r.title}</p>}
                      {r.body && <p className="text-zinc-500 text-sm">{r.body}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-4">
                      <PermissionGate submenu={SUBMENU} action="edit">
                        <Link
                          to={`/customers/reviews/edit/${r.id}`}
                          className="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-400 hover:text-brand transition-colors"
                        >
                          <PencilSquareIcon className="w-5 h-5" />
                        </Link>
                      </PermissionGate>
                      {!r.is_approved && (
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <button
                            type="button"
                            onClick={() => handleApprove(r.id)}
                            className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-zinc-400 hover:text-emerald-400 transition-colors"
                          >
                            <CheckCircleIcon className="w-5 h-5" />
                          </button>
                        </PermissionGate>
                      )}
                      <PermissionGate submenu={SUBMENU} action="delete">
                        <button
                          type="button"
                          onClick={deleting ? undefined : () => handleDelete(r.id)}
                          disabled={deleting}
                          className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 transition-colors disabled:opacity-50"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </PermissionGate>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={reviews.length}
              total={total}
              empty={reviews.length === 0}
            />
          </>
        )}
        {!loading && reviews.length === 0 && (
          <div className="text-center py-12 text-zinc-400">No reviews found</div>
        )}
      </div>
    </div>
  );
};

export default ReviewsPage;
