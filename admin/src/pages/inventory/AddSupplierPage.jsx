import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function AddSupplierPage() {
  const navigate = useNavigate();
  const [companyName, setCompanyName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addSupplier", {
        company_name: companyName.trim(),
        code: code.trim() || null,
        contact_name: contactName.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
        is_active: isActive,
      });
      toast.success("Supplier created");
      navigate("/inventory/suppliers");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create supplier"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/suppliers"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">Add Supplier</h1>
          <p className="admin-page-subtitle">Register a new supplier</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div>
            <label className="admin-label">
              <span className="text-red-400">*</span> Company name
            </label>
            <input
              value={companyName}
              onChange={(ev) => setCompanyName(ev.target.value)}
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
              placeholder="Optional short code"
              className="admin-input w-full"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Email</label>
              <input
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                type="email"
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
          </div>
          <div>
            <label className="admin-label">Contact person</label>
            <input
              value={contactName}
              onChange={(ev) => setContactName(ev.target.value)}
              type="text"
              className="admin-input w-full"
            />
          </div>
          <div>
            <label className="admin-label">Address</label>
            <textarea
              value={address}
              onChange={(ev) => setAddress(ev.target.value)}
              rows={3}
              className="admin-input w-full resize-none"
            />
          </div>
          <div>
            <label className="admin-label">Notes</label>
            <textarea
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
              rows={2}
              className="admin-input w-full resize-none"
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(ev) => setIsActive(ev.target.checked)}
              className="rounded border-zinc-600 text-brand focus:ring-brand"
            />
            <span className="text-sm text-zinc-600 dark:text-zinc-300">Active</span>
          </label>
        </div>

        <div className="flex gap-3 justify-end">
          <Link
            to="/inventory/suppliers"
            className="admin-btn-outline"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary"
          >
            {saving ? "Saving…" : "Add supplier"}
          </button>
        </div>
      </form>
    </div>
  );
}
