import React from "react";
import { ArrowUpTrayIcon, EyeIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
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

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this customer?",
      message: "Their account and related data may be removed. This cannot be undone.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCustomer/${id}`);
      toast.success("Customer deleted");
      refresh();
    } catch {
      toast.error("Failed to delete customer");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Customers</h1>
          <p className="text-sm text-zinc-500 mt-1">{total ?? 0} registered customers</p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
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

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, email or phone..."
        className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 text-sm focus:outline-none focus:border-brand w-72"
      />

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Group</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Phone</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Email</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Joined</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c, i) => (
                  <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-sm">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 text-xs">
                      {c.customer_group_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{c.country_code} {c.phone}</td>
                    <td className="px-4 py-3 text-zinc-500">{c.email ?? "—"}</td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">{new Date(c.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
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
