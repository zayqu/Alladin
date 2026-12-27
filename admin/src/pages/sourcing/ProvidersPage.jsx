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
import { ProviderStatus, ProviderTestResult } from "@/components/SourcingProviderInfo.jsx";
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

  const [testing, setTesting] = React.useState(null);

  const testProvider = async (id) => {
    setTesting(id);
    try {
      const { data } = await api.post(`/api/v1/admin/testSourcingProvider/${id}`);
      if (data.provider.check_ok) toast.success("Connected");
      else toast.error(data.provider.check_message);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not test the connection"));
    } finally {
      setTesting(null);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Sourcing Providers</h1>
          <p className="admin-page-subtitle">
            Where stock can come from. A provider shows Connected only after a real test.
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/sourcing/providers/add" label="Add provider" />
      </div>

      <div className="space-y-4">
        <div className="admin-card overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="admin-spinner" />
            </div>
          ) : providers.length === 0 ? (
            <p className="admin-empty">
              No providers saved yet. Add one to see what it offers and how to connect it.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                {providers.map((provider) => {
                  const ProviderIcon = sourcingIconByName(provider.display_name);
                  return (
                    <div
                      key={provider.id}
                      className="admin-tile p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
                            <ProviderIcon className="w-6 h-6 text-zinc-700 dark:text-zinc-300" aria-hidden />
                          </div>
                          <div>
                            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{provider.display_name}</h3>
                            <p className="text-xs text-zinc-500 font-mono">{provider.provider_code}</p>
                          </div>
                        </div>
                        <ProviderStatus provider={provider} />
                      </div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-300">{provider.description || provider.guide?.about}</p>
                      <ProviderTestResult provider={provider} />
                      {provider.check_ok ? <Link to="/sourcing/find" className="admin-btn-primary w-full">Find products</Link> : null}
                      <div className="flex items-center gap-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                        <PermissionGate submenu={SUBMENU} action="edit">
                          {provider.can_connect ? (
                            <button type="button" onClick={() => testProvider(provider.id)} disabled={testing !== null} className={`${provider.check_ok ? "admin-btn-outline" : "admin-btn-primary"} flex-1`}>
                              {testing === provider.id ? "Testing…" : "Test connection"}
                            </button>
                          ) : null}
                          <Link to={`/sourcing/providers/edit/${provider.id}`} className="admin-btn-outline flex-1">
                            {provider.can_connect ? "Edit" : "How to get access"}
                          </Link>
                        </PermissionGate>
                        <PermissionGate submenu={SUBMENU} action="delete">
                          <button
                            type="button"
                            onClick={() => deleteProvider(provider.id)}
                            className="admin-icon-btn is-danger"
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
