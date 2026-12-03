import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { HiOutlineUser } from "react-icons/hi2";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { classList, mergeStyles } from "@/hooks/vueCompat";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import {
  downloadCustomerGroupImportTemplate,
  parseCustomerGroupImportFile,
  uploadCustomerGroupImportRows,
} from "@/utils/customerGroupImport.js";

const SUBMENU = "cus-groups";

const ACCENT = ["#71717a", "#f59e0b", "#3b82f6", "#10b981", "#a855f7", "#ec4899"];

export default function GroupsPage() {
  const [importOpen, setImportOpen] = React.useState(false);

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getCustomerGroups", { params: { page, per_page: 30 } });
    return paginatedPayload(data.groups);
  }, []);

  const { items: groups, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const deleteGroup = async (id) => {
    const ok = await confirm({
      title: "Delete this group?",
      message: "Customers in this group will no longer be assigned to it.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCustomerGroup/${id}`);
      toast.success("Group deleted");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete group"));
    }
  };

  return (
    <div className={classList("p-6 space-y-6")}>
      <div className={classList("flex items-center justify-between")}>
        <div>
          <h1 className={classList("text-2xl font-bold text-zinc-900 dark:text-zinc-100")}>Customer Groups</h1>
          <p className={classList("text-sm text-zinc-500 dark:text-zinc-400 mt-1")}>
            Organize customers into groups with custom pricing
          </p>
        </div>
        <div className={classList("flex items-center gap-2")}>
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </PermissionActionButton>
          <AddSubmenuButton submenu={SUBMENU} to="/customers/groups/add" label="Add group" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import customer groups from Excel"
        description="Download the template, fill in your pricing segments, then upload. Existing slugs will be updated."
        entityLabel="group"
        downloadTemplate={downloadCustomerGroupImportTemplate}
        parseFile={parseCustomerGroupImportFile}
        uploadRows={(rows, opts) => uploadCustomerGroupImportRows(rows, { api, ...opts })}
      />

      <div className={classList("bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden")}>
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div
              className={classList(
                "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4",
              )}
            >
              {(groups || []).map((group, index) => {
                const color = ACCENT[index % ACCENT.length];
                const discount =
                  group.default_discount_percent != null ? Number(group.default_discount_percent) : 0;
                const members = group.users_count ?? 0;
                return (
                  <div
                    key={group.id}
                    className={classList(
                      "relative bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4 hover:border-zinc-700 transition-colors",
                    )}
                  >
                    <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                      {index + 1}
                    </span>
                    <div className={classList("flex items-start justify-between pl-6")}>
                      <div className={classList("flex items-center gap-3")}>
                        <div
                          className={classList("w-10 h-10 rounded-lg flex items-center justify-center text-xl")}
                          style={mergeStyles(null, {
                            backgroundColor: color + "22",
                            border: "1px solid " + color + "44",
                          })}
                        >
                          <HiOutlineUser className="w-5 h-5" style={{ color }} aria-hidden />
                        </div>
                        <div>
                          <h3 className={classList("font-semibold text-zinc-900 dark:text-zinc-100")}>{group.name}</h3>
                          <p className={classList("text-xs text-zinc-500")}>{members} customers</p>
                        </div>
                      </div>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/customers/groups/edit/${group.id}`}
                        onDelete={() => deleteGroup(group.id)}
                        editClassName={classList(
                          "p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors",
                        )}
                      />
                    </div>
                    <p className={classList("text-sm text-zinc-500 dark:text-zinc-400 line-clamp-3")}>
                      {group.description || "—"}
                    </p>
                    <div className={classList("grid grid-cols-2 gap-2 pt-1")}>
                      <div className={classList("bg-zinc-100 dark:bg-zinc-800 rounded-lg p-2.5")}>
                        <p className={classList("text-xs text-zinc-500")}>Discount</p>
                        <p className={classList("text-sm font-semibold text-brand")}>{discount} %</p>
                      </div>
                      <div className={classList("bg-zinc-100 dark:bg-zinc-800 rounded-lg p-2.5")}>
                        <p className={classList("text-xs text-zinc-500")}>Min. order</p>
                        <p className={classList("text-sm font-semibold text-zinc-800 dark:text-zinc-200")}>
                          {group.minimum_order_tzs != null ? `${group.minimum_order_tzs} TZS` : "—"}
                        </p>
                      </div>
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
              itemCount={groups.length}
              total={total}
              empty={groups.length === 0}
            />
          </>
        )}
        {!loading && groups.length === 0 && (
          <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 text-center m-4">
            No customer groups yet. Create one to segment pricing.
          </p>
        )}
      </div>
    </div>
  );
}
