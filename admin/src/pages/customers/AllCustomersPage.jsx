import React from "react";
import { ArrowUpTrayIcon, EyeIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkDelete } from "@/hooks/useBulkDelete.js";
import { BulkDeleteButton, BulkSelectAll, BulkSelectOne } from "@/components/BulkDelete.jsx";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import toast from "react-hot-toast";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import {
  downloadCustomerImportTemplate,
  parseCustomerImportFile,
  uploadCustomerImportRows,
} from "@/utils/customerImport.js";
import { serverDate } from "@shared/serverTime.js";

const SUBMENU = "cus-list";

const AllCustomersPage = () => {
  const [search, setSearch] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getCustomers", {
        params: { search: search || undefined, page },
      });
      return paginatedPayload(data.customers);
    },
    [search]
  );

  const { items: customers, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search],
    debounceMs: search ? 400 : 0,
  });

  const bulk = useBulkDelete(customers, {
    submenu: SUBMENU,
    route: "deleteCustomersBatch",
    idsKey: "customer_ids",
    one: "customer",
    many: "customers",
    message: "Their accounts are closed and they can no longer sign in. Their orders are kept.",
    refresh,
  });

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this customer?",
      message: "The account is closed and they can no longer sign in. Their orders are kept.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCustomer/${id}`);
      toast.success("Customer deleted");
      bulk.removeId(id);
      refresh();
    } catch {
      toast.error("Failed to delete customer");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Customers</h1>
          <p className="admin-page-subtitle">{total ?? 0} registered customers</p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="admin-btn-outline"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </PermissionActionButton>
          <AddSubmenuButton submenu={SUBMENU} to="/customers/add" label="Add customer" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import customers from Excel"
        description="Download the template, fill in customer rows, then upload. Existing phone numbers will be updated. Default password is Welcome123."
        entityLabel="customer"
        downloadTemplate={downloadCustomerImportTemplate}
        parseFile={parseCustomerImportFile}
        uploadRows={(rows, opts) => uploadCustomerImportRows(rows, { api, ...opts })}
      />

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            bulk.clear();
          }}
          disabled={bulk.deleting}
          placeholder="Search by name, email or phone..."
          className="admin-input w-72"
        />
        <BulkDeleteButton bulk={bulk} />
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  {bulk.canDelete && <th scope="col"><BulkSelectAll bulk={bulk} /></th>}
                  <ListSerialHeader />
                  <th>Customer</th>
                  <th>Group</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c, i) => (
                  <tr key={c.id}>
                    {bulk.canDelete && <td><BulkSelectOne bulk={bulk} id={c.id} name={c.name} /></td>}
                    <ListSerialCell index={i} />
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-sm">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{c.name}</span>
                      </div>
                    </td>
                    <td className="text-zinc-600 dark:text-zinc-400 text-xs">
                      {c.customer_group_name ?? "—"}
                    </td>
                    <td className="text-zinc-500">{c.country_code} {c.phone}</td>
                    <td className="text-zinc-500">{c.email ?? "—"}</td>
                    <td className="text-zinc-400 text-xs">{serverDate(c.created_at).toLocaleDateString()}</td>
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/customers/edit/${c.id}`}
                        onDelete={() => handleDelete(c.id)}
                        EditIcon={EyeIcon}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={customers.length}
              total={total}
              empty={customers.length === 0}
            />
          </>
        )}
        {!loading && customers.length === 0 && (
          <div className="text-center py-12">
            <UserGroupIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-500">No customers found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllCustomersPage;
