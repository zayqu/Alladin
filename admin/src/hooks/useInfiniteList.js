import React from "react";

/** @typedef {{ data?: unknown[], current_page?: number, last_page?: number, total?: number }} Paginator */

/**
 * Accumulates paginated API pages and loads more when the sentinel enters view.
 * @param {{ fetchPage: (page: number) => Promise<{ items: unknown[], meta: Paginator | null }>, deps?: unknown[], debounceMs?: number, enabled?: boolean }} options
 */
export function useInfiniteList({ fetchPage, deps = [], debounceMs = 0, enabled = true }) {
  const [items, setItems] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const sentinelRef = React.useRef(null);
  const loadingLockRef = React.useRef(false);
  const depsKey = JSON.stringify(deps);

  const hasMore = meta ? (meta.current_page ?? 1) < (meta.last_page ?? 1) : false;

  const loadPage = React.useCallback(
    async (pageNum, { append }) => {
      if (!enabled || loadingLockRef.current) return;
      loadingLockRef.current = true;
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const { items: nextItems, meta: nextMeta } = await fetchPage(pageNum);
        setMeta(nextMeta);
        setPage(pageNum);
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
      } finally {
        loadingLockRef.current = false;
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [enabled, fetchPage]
  );

  const refresh = React.useCallback(() => {
    void loadPage(1, { append: false });
  }, [loadPage]);

  React.useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      setItems([]);
      setMeta(null);
      setPage(1);
      void loadPage(1, { append: false });
    };
    if (debounceMs > 0) {
      const t = setTimeout(run, debounceMs);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [enabled, debounceMs, loadPage, depsKey]);

  React.useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || loadingMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadPage(page + 1, { append: true });
        }
      },
      { root: null, rootMargin: "240px 0px", threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadPage, page, items.length]);

  return {
    items,
    meta,
    loading,
    loadingMore,
    hasMore,
    refresh,
    sentinelRef,
    total: meta?.total ?? items.length,
  };
}
