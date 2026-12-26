import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { HiOutlineUser } from "react-icons/hi2";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { classList, mergeStyles } from "@/hooks/vueCompat";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkDelete } from "@/hooks/useBulkDelete.js";
import { BulkDeleteButton, BulkSelectAll, BulkSelectOne } from "@/components/BulkDelete.jsx";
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

const ACCENT = ["#71717a", "#c9973a", "#6f8fb5", "#5c9a77", "#9179a8", "#a9758c"];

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

  const bulk = useBulkDelete(groups, {
    submenu: SUBMENU,
    route: "deleteCustomerGroupsBatch",
    idsKey: "group_ids",
    one: "group",
    many: "groups",
    message: "Customers in these groups stay, but no longer belong to a group.",
    refresh,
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
      bulk.removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete group"));
    }
  };

  return (
    <div className={classList("space-y-6")}>
      <div className={classList("flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap")}>
        <div>
          <h1 className={classList("admin-page-title")}>Customer Groups</h1>
          <p className={classList("admin-page-subtitle")}>
            Organize customers into groups with custom pricing
          </p>
        </div>
        <div className={classList("flex items-center gap-2")}>
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="admin-btn-outline"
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

      {bulk.canDelete && groups.length > 0 && (
        <div className="flex min-h-11 flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-500">
            <BulkSelectAll bulk={bulk} /> Select all
          </label>
          <BulkDeleteButton bulk={bulk} />
        </div>
      )}

      <div className={classList("admin-card overflow-x-auto")}>
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="admin-spinner" />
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
                      "admin-tile relative p-5 space-y-4",
                    )}
                  >
                    <div className={classList("flex items-start justify-between")}>
                      <div className={classList("flex items-center gap-3")}>
                        {bulk.canDelete && <BulkSelectOne bulk={bulk} id={group.id} name={group.name} />}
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
                          "admin-icon-btn",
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
          <p className="admin-empty">
            No customer groups yet. Create one to segment pricing.
          </p>
        )}
      </div>
    </div>
  );
}
