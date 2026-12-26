import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function EditWarehousePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const wid = Number(id);

  const [loading, setLoading] = React.useState(true);
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [addressLine, setAddressLine] = React.useState("");
  const [city, setCity] = React.useState("");
  const [region, setRegion] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let c = false;
    (async () => {
      if (!Number.isFinite(wid)) {
        navigate("/inventory/warehouses");
        return;
      }
      try {
        const { data } = await api.get(`/api/v1/admin/getWarehouse/${wid}`);
        const w = data.warehouse;
        if (c || !w) return;
        setCode(w.code ?? "");
        setName(w.name ?? "");
        setPhone(w.phone ?? "");
        setAddressLine(w.address_line ?? "");
        setCity(w.city ?? "");
        setRegion(w.region ?? "");
        setCountry(w.country ?? "Tanzania");
        setIsActive(Boolean(w.is_active));
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load warehouse"));
        navigate("/inventory/warehouses");
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [wid, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Code and name are required");
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateWarehouse/${wid}`, {
        code: code.trim(),
        name: name.trim(),
        phone: phone.trim() || null,
        address_line: addressLine.trim() || null,
        city: city.trim() || null,
        region: region.trim() || null,
        country: country.trim() || null,
        is_active: isActive,
      });
      toast.success("Warehouse updated");
      navigate("/inventory/warehouses");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not update warehouse"));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    const ok = await confirm({
      title: "Delete this warehouse?",
      message: "All stock rows for this warehouse will be removed.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteWarehouse/${wid}`);
      toast.success("Warehouse deleted");
      navigate("/inventory/warehouses");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not delete"));
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/warehouses"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">Edit Warehouse</h1>
          <p className="admin-page-subtitle">
            <span className="text-brand">{name}</span>
          </p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="admin-label">Name</label>
              <input
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Code</label>
              <input
                value={code}
                onChange={(ev) => setCode(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Phone</label>
              <input
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">
                Address line
              </label>
              <input
                value={addressLine}
                onChange={(ev) => setAddressLine(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">City</label>
              <input
                value={city}
                onChange={(ev) => setCity(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Region</label>
              <input
                value={region}
                onChange={(ev) => setRegion(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Country</label>
              <input
                value={country}
                onChange={(ev) => setCountry(ev.target.value)}
                type="text"
                className="admin-input w-full"
              />
            </div>
            <label className="sm:col-span-2 flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(ev) => setIsActive(ev.target.checked)}
                className="rounded border-zinc-600 text-brand focus:ring-brand"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-300">Active</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => void onDelete()}
            className="px-5 py-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-sm font-medium transition-colors flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" aria-hidden />
            Delete
          </button>
          <div className="flex gap-3">
            <Link
              to="/inventory/warehouses"
              className="admin-btn-outline"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              type="submit"
              className="admin-btn-primary"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
