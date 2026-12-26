import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import { usePermissionStore } from "@/stores/permissionStore.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";

/** Tick rows and delete them together. Use with BulkDeleteButton, BulkSelectAll and BulkSelectOne. */
export function useBulkDelete(items, { submenu, route, idsKey, one, many, message, refresh }) {
  const selection = useBulkSelection(items);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(submenu, "delete"));
  const { selected, clear } = selection;

  const deleteSelected = async () => {
    const label = `${selected.length} ${selected.length === 1 ? one : many}`;
    if (!(await confirm({ title: `Delete ${label}?`, message, confirmLabel: `Delete ${label}` }))) return;
    setDeleting(true);
    try {
      const { data } = await api.post(`/api/v1/admin/${route}`, { [idsKey]: selected });
      toast.success(`${data.deleted_count} deleted.${data.unavailable_count ? ` ${data.unavailable_count} already gone.` : ""}`);
      clear();
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, `Could not delete the selected ${many}`));
    } finally {
      setDeleting(false);
    }
  };

  return { ...selection, canDelete, deleting, deleteSelected, many };
}
