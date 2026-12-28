import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function AddWarehousePage() {
  const navigate = useNavigate();
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [addressLine, setAddressLine] = React.useState("");
  const [city, setCity] = React.useState("");
  const [region, setRegion] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Code and name are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addWarehouse", {
        code: code.trim(),
        name: name.trim(),
        phone: phone.trim() || null,
        address_line: addressLine.trim() || null,
        city: city.trim() || null,
        region: region.trim() || null,
        country: country.trim() || null,
        is_active: isActive,
      });
      toast.success("Warehouse created");
      navigate("/inventory/warehouses");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create warehouse"));
    } finally {
      setSaving(false);
    }
  };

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
          <h1 className="admin-page-title">Add Warehouse</h1>
          <p className="admin-page-subtitle">Register a new storage location</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="admin-label">
                <span className="text-red-400">*</span> Name
              </label>
              <input
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                type="text"
                placeholder="Main warehouse"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">
                <span className="text-red-400">*</span> Code
              </label>
              <input
                value={code}
                onChange={(ev) => setCode(ev.target.value)}
                type="text"
                placeholder="WH-001"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Phone</label>
              <input
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                type="text"
                placeholder="+ country code and number"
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

        <div className="flex gap-3 justify-end">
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
            {saving ? "Saving…" : "Add warehouse"}
          </button>
        </div>
      </form>
    </div>
  );
}
