import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import DiscountCatalogueSelectors from "@/components/DiscountCatalogueSelectors.jsx";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

export default function EditDiscountPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [type, setType] = React.useState("percentage");
  const [value, setValue] = React.useState("");
  const [appliesTo, setAppliesTo] = React.useState("all");
  const [categoryId, setCategoryId] = React.useState("");
  const [productId, setProductId] = React.useState("");
  const [minimumOrderTzs, setMinimumOrderTzs] = React.useState("");
  const [maximumDiscountTzs, setMaximumDiscountTzs] = React.useState("");
  const [priority, setPriority] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [startsAt, setStartsAt] = React.useState("");
  const [endsAt, setEndsAt] = React.useState("");

  const isoToDateOnly = React.useCallback((s) => {
    if (!s) return "";
    const d = String(s).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
  }, []);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/api/v1/admin/getMarketingDiscount/${id}`);
      const d = data.discount;
      setName(d.name ?? "");
      setSlug(d.slug ?? "");
      setType(d.type ?? "percentage");
      setValue(String(d.value ?? ""));
      setAppliesTo(d.applies_to ?? "all");
      setCategoryId(d.category_id != null ? String(d.category_id) : "");
      setProductId(d.product_id != null ? String(d.product_id) : "");
      setMinimumOrderTzs(d.minimum_order_tzs != null ? String(d.minimum_order_tzs) : "");
      setMaximumDiscountTzs(d.maximum_discount_tzs != null ? String(d.maximum_discount_tzs) : "");
      setPriority(d.priority != null ? String(d.priority) : "");
      setIsActive(Boolean(d.is_active));
      setStartsAt(isoToDateOnly(d.starts_at));
      setEndsAt(isoToDateOnly(d.ends_at));
    } catch {
      toast.error("Discount not found");
      navigate("/marketing/discounts");
    } finally {
      setLoading(false);
    }
  }, [id, navigate, isoToDateOnly]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const submit = async (e) => {
    e.preventDefault();
    const v = Number(value);
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (Number.isNaN(v) || v < 0) {
      toast.error("Value must be a non-negative number");
      return;
    }
    if (appliesTo === "category" && !categoryId) {
      toast.error("Pick a category");
      return;
    }
    if (appliesTo === "product" && !productId) {
      toast.error("Pick a product");
      return;
    }

    const body = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      type,
      value: v,
      applies_to: appliesTo,
      category_id: appliesTo === "category" ? Number(categoryId) : null,
      product_id: appliesTo === "product" ? Number(productId) : null,
      is_active: isActive,
      minimum_order_tzs: minimumOrderTzs === "" ? null : Number(minimumOrderTzs),
      maximum_discount_tzs: maximumDiscountTzs === "" ? null : Number(maximumDiscountTzs),
      priority: priority === "" ? null : Number(priority),
      starts_at: startsAt || null,
      ends_at: endsAt || null,
    };

    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateMarketingDiscount/${id}`, body);
      toast.success("Discount updated");
      navigate("/marketing/discounts");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save discount"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/discounts" className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Discount</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Marketing rule #{id}</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Details
          </h2>
          <div>
            <label className={lbl}>
              Name <span className="text-red-400">*</span>
            </label>
            <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className={lbl}>Slug</label>
            <input className={`${FIELD} font-mono`} value={slug} onChange={(e) => setSlug(e.target.value)} />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Discount
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={lbl}>Applies to</label>
              <select
                className={FIELD}
                value={appliesTo}
                onChange={(e) => {
                  setAppliesTo(e.target.value);
                  setCategoryId("");
                  setProductId("");
                }}
              >
                <option value="all">All products</option>
                <option value="category">One category</option>
                <option value="product">One product</option>
              </select>
            </div>
            <DiscountCatalogueSelectors
              appliesTo={appliesTo}
              categoryId={categoryId}
              onCategoryIdChange={setCategoryId}
              productId={productId}
              onProductIdChange={setProductId}
            />
            <div>
              <label className={lbl}>Type</label>
              <select className={FIELD} value={type} onChange={(e) => setType(e.target.value)}>
                <option value="percentage">Percentage</option>
                <option value="fixed_amount">Fixed TZS amount</option>
              </select>
            </div>
            <div>
              <label className={lbl}>
                Value <span className="text-red-400">*</span>
              </label>
              <input className={`${FIELD} font-mono`} type="number" min={0} step="any" value={value} onChange={(e) => setValue(e.target.value)} required />
            </div>
            <div>
              <label className={lbl}>Minimum order TZS</label>
              <input className={FIELD} type="number" min={0} step="any" value={minimumOrderTzs} onChange={(e) => setMinimumOrderTzs(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Max discount TZS</label>
              <input className={FIELD} type="number" min={0} step="any" value={maximumDiscountTzs} onChange={(e) => setMaximumDiscountTzs(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Priority</label>
              <input className={FIELD} type="number" min={0} value={priority} onChange={(e) => setPriority(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 pt-7">
              <input id="ed-active" type="checkbox" className="rounded border-zinc-500" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="ed-active" className="text-sm text-zinc-600 dark:text-zinc-400">
                Active
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Schedule
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Starts</label>
              <input className={FIELD} type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Ends</label>
              <input className={FIELD} type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link to="/marketing/discounts" className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-medium">
            Cancel
          </Link>
          <button disabled={saving} type="submit" className="admin-btn-primary text-sm disabled:opacity-50">
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
