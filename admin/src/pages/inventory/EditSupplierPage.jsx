import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function EditSupplierPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const sid = Number(id);

  const [loading, setLoading] = React.useState(true);
  const [companyName, setCompanyName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let c = false;
    (async () => {
      if (!Number.isFinite(sid)) {
        navigate("/inventory/suppliers");
        return;
      }
      try {
        const { data } = await api.get(`/api/v1/admin/getSupplier/${sid}`);
        const s = data.supplier;
        if (c || !s) return;
        setCompanyName(s.company_name ?? "");
        setCode(s.code ?? "");
        setContactName(s.contact_name ?? "");
        setEmail(s.email ?? "");
        setPhone(s.phone ?? "");
        setAddress(s.address ?? "");
        setNotes(s.notes ?? "");
        setIsActive(Boolean(s.is_active));
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load supplier"));
        navigate("/inventory/suppliers");
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [sid, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateSupplier/${sid}`, {
        company_name: companyName.trim(),
        code: code.trim() || null,
        contact_name: contactName.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
        is_active: isActive,
      });
      toast.success("Supplier updated");
      navigate("/inventory/suppliers");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save supplier"));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    const ok = await confirm({
      title: "Delete this supplier?",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteSupplier/${sid}`);
      toast.success("Supplier deleted");
      navigate("/inventory/suppliers");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not delete"));
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-2xl">
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/suppliers"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Supplier</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            <span className="text-brand">{companyName}</span>
          </p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Company name</label>
            <input
              value={companyName}
              onChange={(ev) => setCompanyName(ev.target.value)}
              type="text"
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Code</label>
            <input
              value={code}
              onChange={(ev) => setCode(ev.target.value)}
              type="text"
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Email</label>
              <input
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                type="email"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Phone</label>
              <input
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Contact person</label>
            <input
              value={contactName}
              onChange={(ev) => setContactName(ev.target.value)}
              type="text"
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Address</label>
            <textarea
              value={address}
              onChange={(ev) => setAddress(ev.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Notes</label>
            <textarea
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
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
              to="/inventory/suppliers"
              className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              type="submit"
              className="admin-btn-primary text-sm transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
