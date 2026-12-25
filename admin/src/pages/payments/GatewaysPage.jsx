import React from "react";
import { Link } from "react-router-dom";
import { TrashIcon } from "@heroicons/react/24/outline";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import api from "@/api/http";
import { gatewayIconByName } from "@/ui/iconHelpers.jsx";
import { confirm } from "@/hooks/confirm.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton } from "@/components/SubmenuActions.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";

const SUBMENU = "pay-gateways";

function gatewayStatus(gateway) {
  if (!gateway.is_integrated) return { label: "Not connected", className: "text-zinc-500" };
  if (!gateway.is_configured) return { label: gateway.needs_instructions ? "Add bank details" : "Add keys", className: "text-brand", warn: true };
  if (!gateway.is_active) return { label: "Off", className: "text-zinc-500" };
  if (gateway.mode === "test") return { label: "Test mode", className: "text-brand", warn: true };
  return { label: "Live", className: "text-emerald-400" };
}

export default function GatewaysPage() {
  const { formatMoneyTzs } = useFormatMoney();

  const fetchPage = React.useCallback(async (_page) => {
    const { data } = await api.get("/api/v1/admin/getGateways");
    return paginatedPayload(data.gateways);
  }, []);

  const { items: gateways, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const toggleGateway = async (gateway) => {
    try {
      await api.put(`/api/v1/admin/updateGateway/${gateway.id}`, {
        is_active: !gateway.is_active,
      });
      toast.success(gateway.is_active ? "Gateway disabled" : "Gateway enabled");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update gateway"));
    }
  };

  const deleteGateway = async (id) => {
    const ok = await confirm({
      title: "Remove this payment gateway?",
      message: "Customers will no longer see it at checkout. You can add it again later.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteGateway/${id}`);
      toast.success("Gateway removed");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not remove gateway"));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Payment Gateways</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Gateways switched on here are offered to customers at checkout.
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/payments/gateways/add" label="Add gateway" />
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Configured Gateways</h2>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            </div>
          ) : gateways.length === 0 ? (
            <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 text-center m-4">
              No gateways saved yet. Add one so customers can pay at checkout.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                {gateways.map((gateway, i) => {
                  const GatewayIcon = gatewayIconByName(gateway.display_name);
                  return (
                    <div
                      key={gateway.id}
                      className={`relative bg-zinc-50 dark:bg-zinc-900 border rounded-xl p-5 space-y-4 transition-colors ${
                        gateway.is_active ? "border-zinc-200 dark:border-zinc-800 hover:border-zinc-700" : "border-zinc-800/50 opacity-60"
                      }`}
                    >
                      <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                        {i + 1}
                      </span>
                      <div className="flex items-start justify-between pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
                            <GatewayIcon className="w-6 h-6 text-zinc-700 dark:text-zinc-300" aria-hidden />
                          </div>
                          <div>
                            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{gateway.display_name}</h3>
                            <p className="text-xs text-zinc-500 font-mono">{gateway.provider_code}</p>
                          </div>
                        </div>
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <button
                            type="button"
                            onClick={() => toggleGateway(gateway)}
                            disabled={!gateway.is_integrated && !gateway.is_active}
                            title={gateway.is_integrated ? undefined : "Not connected to checkout yet"}
                            className={`relative inline-flex shrink-0 h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed ${
                              gateway.is_active ? "bg-brand" : "bg-zinc-200 dark:bg-zinc-700"
                            }`}
                            aria-label={gateway.is_active ? "Disable gateway" : "Enable gateway"}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                                gateway.is_active ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        </PermissionGate>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-zinc-100 dark:bg-zinc-800 rounded-lg p-2.5">
                          <p className="text-xs text-zinc-500">Completed payments</p>
                          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{gateway.txn_count}</p>
                        </div>
                        <div className="bg-zinc-100 dark:bg-zinc-800 rounded-lg p-2.5">
                          <p className="text-xs text-zinc-500">Volume</p>
                          <p className="text-sm font-bold text-brand">{formatMoneyTzs(gateway.volume_tzs)}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-600 dark:text-zinc-300">{gateway.fee_note || "—"}</span>
                        <span className={gatewayStatus(gateway).className}>
                          <span className="inline-flex items-center gap-1">
                            {gatewayStatus(gateway).warn ? <HiOutlineExclamationTriangle className="w-3.5 h-3.5" aria-hidden /> : null}
                            {gatewayStatus(gateway).label}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <Link
                            to={`/payments/gateways/edit/${gateway.id}`}
                            className="flex-1 text-center py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-medium transition-colors"
                          >
                            Edit
                          </Link>
                        </PermissionGate>
                        <PermissionGate submenu={SUBMENU} action="delete">
                          <button
                            type="button"
                            onClick={() => deleteGateway(gateway.id)}
                            className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-500 hover:text-red-400 transition-colors"
                            aria-label="Delete gateway"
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
                itemCount={gateways.length}
                total={total}
                empty={gateways.length === 0}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
