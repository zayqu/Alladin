import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const EditCouponPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({ code: "", type: "percentage", value: "", minimum_order_tzs: "", maximum_discount_tzs: "", usage_limit: "", is_active: true, expires_at: "" });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getCoupons", { params: { per_page: 500 } });
        const c = (data.coupons?.data ?? []).find((x) => String(x.id) === String(id));
        if (cancelled) return;
        if (c) {
          setForm({
            code: c.code ?? "",
            type: c.type ?? "percentage",
            value: String(c.value ?? ""),
            minimum_order_tzs: String(c.minimum_order_tzs ?? ""),
            maximum_discount_tzs: c.maximum_discount_tzs ? String(c.maximum_discount_tzs) : "",
            usage_limit: c.usage_limit ? String(c.usage_limit) : "",
            is_active: !!c.is_active,
            expires_at: c.expires_at ? c.expires_at.slice(0, 10) : "",
          });
        } else {
          toast.error("Coupon not found");
          navigate("/marketing/coupons");
        }
      } catch {
        if (!cancelled) toast.error("Failed to load coupon");
        if (!cancelled) navigate("/marketing/coupons");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, navigate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateCoupon/${id}`, {
        code: form.code || undefined,
        type: form.type,
        value: Number(form.value),
        minimum_order_tzs: form.minimum_order_tzs ? Number(form.minimum_order_tzs) : undefined,
        maximum_discount_tzs: form.maximum_discount_tzs ? Number(form.maximum_discount_tzs) : null,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        is_active: form.is_active,
        expires_at: form.expires_at || null,
      });
      toast.success("Coupon updated");
      navigate("/marketing/coupons");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update coupon"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-48"><div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/marketing/coupons")} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Coupon</h1>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Code</label>
          <input value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
            className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand font-mono uppercase tracking-widest" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Type</label>
            <select value={form.type} onChange={(e) => setField("type", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Value ({form.type === "percentage" ? "%" : "TZS"})</label>
            <input type="number" value={form.value} onChange={(e) => setField("value", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Min Order (TZS)</label>
            <input type="number" value={form.minimum_order_tzs} onChange={(e) => setField("minimum_order_tzs", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand" />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Usage Limit</label>
            <input type="number" value={form.usage_limit} onChange={(e) => setField("usage_limit", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Expires At</label>
            <input type="date" value={form.expires_at} onChange={(e) => setField("expires_at", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand" />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Status</label>
            <select value={form.is_active ? "1" : "0"} onChange={(e) => setField("is_active", e.target.value === "1")}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand">
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={handleSave} disabled={saving}
          className="admin-btn-primary disabled:opacity-50 text-sm">
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button onClick={() => navigate("/marketing/coupons")} className="px-6 py-2.5 text-zinc-500 font-medium text-sm">Cancel</button>
      </div>
    </div>
  );
};

export default EditCouponPage;
