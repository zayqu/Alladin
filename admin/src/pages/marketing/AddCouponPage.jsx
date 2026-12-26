import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const AddCouponPage = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    code: "",
    type: "percentage",
    value: "",
    minimum_order_tzs: "",
    maximum_discount_tzs: "",
    usage_limit: "",
    is_active: true,
    expires_at: "",
  });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSave = async () => {
    if (!form.type || !form.value) { toast.error("Type and value are required"); return; }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addCoupon", {
        code: form.code || undefined,
        type: form.type,
        value: Number(form.value),
        minimum_order_tzs: form.minimum_order_tzs ? Number(form.minimum_order_tzs) : undefined,
        maximum_discount_tzs: form.maximum_discount_tzs ? Number(form.maximum_discount_tzs) : undefined,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : undefined,
        is_active: form.is_active,
        expires_at: form.expires_at || undefined,
      });
      toast.success("Coupon created");
      navigate("/marketing/coupons");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to create coupon"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/marketing/coupons")} className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <h1 className="admin-page-title">Add Coupon</h1>
      </div>

      <div className="admin-card p-5 space-y-4">
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Coupon Code (leave blank to auto-generate)</label>
          <input value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
            className="admin-input w-full font-mono uppercase tracking-widest"
            placeholder="e.g. SAVE20" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Type *</label>
            <select value={form.type} onChange={(e) => setField("type", e.target.value)}
              className="admin-input w-full">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (TZS)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">
              Value * ({form.type === "percentage" ? "%" : "TZS"})
            </label>
            <input type="number" value={form.value} onChange={(e) => setField("value", e.target.value)}
              className="admin-input w-full"
              placeholder={form.type === "percentage" ? "e.g. 20" : "e.g. 5000"} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Min Order (TZS)</label>
            <input type="number" value={form.minimum_order_tzs} onChange={(e) => setField("minimum_order_tzs", e.target.value)}
              className="admin-input w-full"
              placeholder="0" />
          </div>
          {form.type === "percentage" && (
            <div className="space-y-1">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Max Discount (TZS)</label>
              <input type="number" value={form.maximum_discount_tzs} onChange={(e) => setField("maximum_discount_tzs", e.target.value)}
                className="admin-input w-full"
                placeholder="No cap" />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Usage Limit</label>
            <input type="number" value={form.usage_limit} onChange={(e) => setField("usage_limit", e.target.value)}
              className="admin-input w-full"
              placeholder="Unlimited" />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Expires At</label>
            <input type="date" value={form.expires_at} onChange={(e) => setField("expires_at", e.target.value)}
              className="admin-input w-full" />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Status</label>
          <select value={form.is_active ? "1" : "0"} onChange={(e) => setField("is_active", e.target.value === "1")}
            className="admin-input w-full">
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={handleSave} disabled={saving}
          className="admin-btn-primary">
          {saving ? "Saving..." : "Create Coupon"}
        </button>
        <button onClick={() => navigate("/marketing/coupons")} className="admin-btn-outline">Cancel</button>
      </div>
    </div>
  );
};

export default AddCouponPage;
