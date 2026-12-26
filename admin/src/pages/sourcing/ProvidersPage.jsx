import React from "react";
import { Link } from "react-router-dom";
import { TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { sourcingIconByName } from "@/ui/iconHelpers.jsx";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton } from "@/components/SubmenuActions.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";

const SUBMENU = "src-providers";

export default function ProvidersPage() {
  const fetchPage = React.useCallback(async (_page) => {
    const { data } = await api.get("/api/v1/admin/getSourcingProviders");
    return paginatedPayload(data.providers);
  }, []);

  const { items: providers, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const toggleProvider = async (provider) => {
    try {
      await api.put(`/api/v1/admin/updateSourcingProvider/${provider.id}`, {
        is_active: !provider.is_active,
      });
      toast.success(provider.is_active ? "Marked off" : "Marked as the one in use");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update provider"));
    }
  };

  const deleteProvider = async (id) => {
    const ok = await confirm({
      title: "Remove this sourcing provider?",
      message: "You can add it again later.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteSourcingProvider/${id}`);
      toast.success("Provider removed");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not remove provider"));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Sourcing Providers</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            A reference list of platforms for sourcing stock. None of these connect to a live API yet — this is
            just a place to keep notes and keys until one is chosen and a real integration is built.
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/sourcing/providers/add" label="Add provider" />
      </div>

      <div className="space-y-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            </div>
          ) : providers.length === 0 ? (
            <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 text-center m-4">
              No providers saved yet. Add one to keep notes and keys on file, such as 1688, CJdropshipping, Alibaba.com,
              AliExpress or GullTrans.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                {providers.map((provider, i) => {
                  const ProviderIcon = sourcingIconByName(provider.display_name);
                  return (
                    <div
                      key={provider.id}
                      className={`relative bg-zinc-50 dark:bg-zinc-900 border rounded-xl p-5 space-y-4 transition-colors ${
                        provider.is_active ? "border-zinc-200 dark:border-zinc-800 hover:border-zinc-700" : "border-zinc-800/50 opacity-60"
                      }`}
                    >
                      <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                        {i + 1}
                      </span>
                      <div className="flex items-start justify-between pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
                            <ProviderIcon className="w-6 h-6 text-zinc-700 dark:text-zinc-300" aria-hidden />
                          </div>
                          <div>
                            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{provider.display_name}</h3>
                            <p className="text-xs text-zinc-500 font-mono">{provider.provider_code}</p>
                          </div>
                        </div>
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <button
                            type="button"
                            onClick={() => toggleProvider(provider)}
                            title="Just a marker for staff — turning this on does not connect to anything"
                            className={`relative inline-flex shrink-0 h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                              provider.is_active ? "bg-brand" : "bg-zinc-200 dark:bg-zinc-700"
                            }`}
                            aria-label={provider.is_active ? "Mark as not in use" : "Mark as the one in use"}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                                provider.is_active ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        </PermissionGate>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 min-h-[1rem]">{provider.description || "—"}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-500">Reference only — not connected</span>
                        <span className={provider.is_active ? "text-brand" : "text-zinc-500"}>
                          {provider.is_active ? "Currently in use" : "Off"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <Link
                            to={`/sourcing/providers/edit/${provider.id}`}
                            className="flex-1 text-center py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-medium transition-colors"
                          >
                            Edit
                          </Link>
                        </PermissionGate>
                        <PermissionGate submenu={SUBMENU} action="delete">
                          <button
                            type="button"
                            onClick={() => deleteProvider(provider.id)}
                            className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-500 hover:text-red-400 transition-colors"
                            aria-label="Delete provider"
                          >
                            <TrashIcon className="w-4 h-4" aria-hidden />
                          </button>
                        </PermissionGate>
                      </div>
                    </div>
                  );
                })}
              </div>
              <InfiniteScrollFooter
                sentinelRef={sentinelRef}
                loading={loading}
                loadingMore={loadingMore}
                hasMore={hasMore}
                itemCount={providers.length}
                total={total}
                empty={providers.length === 0}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
