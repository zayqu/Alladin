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
  const [country, setCountry] = React.useState("Tanzania");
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
        country: country.trim() || "Tanzania",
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
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/warehouses"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Add Warehouse</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Register a new storage location</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                <span className="text-red-400">*</span> Name
              </label>
              <input
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                type="text"
                placeholder="Main warehouse"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                <span className="text-red-400">*</span> Code
              </label>
              <input
                value={code}
                onChange={(ev) => setCode(ev.target.value)}
                type="text"
                placeholder="WH-001"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Phone</label>
              <input
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                type="text"
                placeholder="+255…"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Address line
              </label>
              <input
                value={addressLine}
                onChange={(ev) => setAddressLine(ev.target.value)}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">City</label>
              <input
                value={city}
                onChange={(ev) => setCity(ev.target.value)}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Region</label>
              <input
                value={region}
                onChange={(ev) => setRegion(ev.target.value)}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Country</label>
              <input
                value={country}
                onChange={(ev) => setCountry(ev.target.value)}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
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
            className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary text-sm transition-colors disabled:opacity-60"
          >
            {saving ? "Saving…" : "Add warehouse"}
          </button>
        </div>
      </form>
    </div>
  );
}
