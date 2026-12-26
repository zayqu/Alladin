import React from "react";
import { PencilSquareIcon, TrashIcon, CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import toast from "react-hot-toast";
import { PermissionActionButton } from "@/components/SubmenuActions.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";

const SUBMENU = "set-shipping";

const ShippingSettingsPage = () => {
  const [locations, setLocations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [editId, setEditId] = React.useState(null);
  const [editName, setEditName] = React.useState("");
  const [addMode, setAddMode] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const fetchLocations = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getShippingLocations", {
        params: { per_page: 200 },
      });
      setLocations(asList(data.shipping_locations));
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to load shipping locations"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { fetchLocations(); }, [fetchLocations]);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addShippingLocation", { name: newName.trim() });
      toast.success("Location added");
      setNewName("");
      setAddMode(false);
      fetchLocations();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to add location"));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id) => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateShippingLocation/${id}`, { name: editName.trim() });
      toast.success("Location updated");
      setEditId(null);
      fetchLocations();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update location"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this shipping location?",
      message: "Customers will no longer see this milestone at checkout.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteShippingLocation/${id}`);
      toast.success("Location deleted");
      fetchLocations();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to delete location"));
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Shipping Locations</h1>
          <p className="admin-page-subtitle">
            Manage the shipment checkpoint locations shown to customers
          </p>
        </div>
        <PermissionActionButton
          submenu={SUBMENU}
          action="add"
          onClick={() => { setAddMode(true); setNewName(""); }}
          className="admin-btn-primary"
        >
          Add Location
        </PermissionActionButton>
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="admin-spinner" />
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {addMode && (
              <div className="flex items-center gap-3 px-4 py-3 bg-brand/5">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                  autoFocus
                  placeholder="Location name (e.g. Shanghai Port)"
                  className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-800 border border-brand rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none"
                />
                <button onClick={handleAdd} disabled={saving}
                  className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition-colors">
                  <CheckIcon className="w-4 h-4" />
                </button>
                <button onClick={() => setAddMode(false)}
                  className="admin-icon-btn is-danger">
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            )}

            {locations.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                {editId === l.id ? (
                  <>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleUpdate(l.id)}
                      autoFocus
                      className="flex-1 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-800 border border-brand rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none"
                    />
                    <button onClick={() => handleUpdate(l.id)} disabled={saving}
                      className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25">
                      <CheckIcon className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditId(null)}
                      className="admin-icon-btn is-danger">
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-zinc-900 dark:text-zinc-100 font-medium">{l.name}</span>
                    <PermissionGate submenu={SUBMENU} action="edit">
                      <button
                        onClick={() => { setEditId(l.id); setEditName(l.name); }}
                        className="admin-icon-btn"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                      </button>
                    </PermissionGate>
                    <PermissionGate submenu={SUBMENU} action="delete">
                      <button onClick={() => handleDelete(l.id)}
                        className="admin-icon-btn is-danger">
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </PermissionGate>
                  </>
                )}
              </div>
            ))}

            {locations.length === 0 && !addMode && (
              <div className="text-center py-10 text-zinc-400">No shipping locations yet. Add one above.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShippingSettingsPage;
