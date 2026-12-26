import React from "react";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

export function ListSerialHeader({ className = "w-12" }) {
  return (
    <th className={className}>#</th>
  );
}

export function ListSerialCell({ index, className = "text-sm text-zinc-500" }) {
  return <td className={className}>{index + 1}</td>;
}

export function ListImageHeader({ label = "Image", className = "w-16" }) {
  return (
    <th className={className}>{label}</th>
  );
}

export function ListImageCell({ src, alt = "", className }) {
  const resolved = resolveMediaUrl(src);
  return (
    <td className={className}>
      {resolved ? (
        <img
          src={resolved}
          alt={alt}
          className="w-12 h-12 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800"
        />
      ) : (
        <div className="w-12 h-12 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-center text-xs text-zinc-400">
          —
        </div>
      )}
    </td>
  );
}

export default function InfiniteScrollFooter({
  sentinelRef,
  loading,
  loadingMore,
  hasMore,
  itemCount = 0,
  total,
  empty = false,
}) {
  if (empty && !loading) {
    return null;
  }

  return (
    <div ref={sentinelRef} className="px-4 py-4" style={{ borderTop: "1px solid var(--line)" }}>
      {loadingMore ? (
        <div className="flex items-center justify-center gap-2 text-sm text-zinc-500">
          <div className="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          Loading more…
        </div>
      ) : hasMore ? (
        <p className="text-center text-xs text-zinc-500">Scroll for more</p>
      ) : itemCount > 0 ? (
        <p className="text-center text-xs text-zinc-500">
          Showing all {total != null ? `${itemCount} of ${total}` : itemCount}
        </p>
      ) : null}
    </div>
  );
}
