import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import DiscountCatalogueSelectors from "@/components/DiscountCatalogueSelectors.jsx";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

export default function AddDiscountPage() {
  const navigate = useNavigate();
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
      toast.error("Pick a category for this discount");
      return;
    }
    if (appliesTo === "product" && !productId) {
      toast.error("Pick a product for this discount");
      return;
    }

    const body = {
      name: name.trim(),
      type,
      value: v,
      applies_to: appliesTo,
      category_id: appliesTo === "category" ? Number(categoryId) : null,
      product_id: appliesTo === "product" ? Number(productId) : null,
      is_active: isActive,
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      ...(minimumOrderTzs === "" ? {} : { minimum_order_tzs: Number(minimumOrderTzs) }),
      ...(maximumDiscountTzs === "" ? {} : { maximum_discount_tzs: Number(maximumDiscountTzs) }),
      ...(priority === "" ? {} : { priority: Number(priority) }),
      ...(startsAt ? { starts_at: startsAt } : {}),
      ...(endsAt ? { ends_at: endsAt } : {}),
    };

    setSaving(true);
    try {
      await api.post("/api/v1/admin/addMarketingDiscount", body);
      toast.success("Discount created");
      navigate("/marketing/discounts");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create discount"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/marketing/discounts"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Add Discount Rule</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Matches backend marketing discounts (<code className="text-xs">percentage</code> or{" "}
            <code className="text-xs">fixed_amount</code> against TZS)
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Details
          </h2>
          <div className="space-y-4">
            <div>
              <label className={lbl}>
                Name <span className="text-red-400">*</span>
              </label>
              <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="Summer sale 10%" required />
            </div>
            <div>
              <label className={lbl}>Slug (optional)</label>
              <input className={`${FIELD} font-mono`} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto from name when empty" />
            </div>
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
                <option value="all">All store products</option>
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
                <option value="percentage">Percentage off</option>
                <option value="fixed_amount">Fixed TZS discount</option>
              </select>
            </div>
            <div>
              <label className={lbl}>
                Value <span className="text-red-400">*</span>
              </label>
              <input className={`${FIELD} font-mono`} type="number" min={0} step="any" value={value} onChange={(e) => setValue(e.target.value)} required />
              <p className="text-[11px] text-zinc-500 mt-1">
                Percent is 0–100; fixed amount subtracts directly from eligible line totals in TZS.
              </p>
            </div>
            <div>
              <label className={lbl}>Minimum order TZS</label>
              <input className={FIELD} type="number" min={0} step="any" value={minimumOrderTzs} onChange={(e) => setMinimumOrderTzs(e.target.value)} placeholder="optional" />
            </div>
            <div>
              <label className={lbl}>Max discount TZS (cap)</label>
              <input
                className={FIELD}
                type="number"
                min={0}
                step="any"
                value={maximumDiscountTzs}
                onChange={(e) => setMaximumDiscountTzs(e.target.value)}
                placeholder="optional — mostly for percent rules"
              />
            </div>
            <div>
              <label className={lbl}>Priority</label>
              <input className={FIELD} type="number" min={0} value={priority} onChange={(e) => setPriority(e.target.value)} placeholder="0 = default" />
            </div>
            <div className="flex items-center gap-2 pt-7">
              <input id="d-active" type="checkbox" className="rounded border-zinc-500" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="d-active" className="text-sm text-zinc-600 dark:text-zinc-400">
                Active
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Schedule (optional)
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
          <Link to="/marketing/discounts" className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium">
            Cancel
          </Link>
          <button disabled={saving} type="submit" className="admin-btn-primary text-sm disabled:opacity-50">
            {saving ? "Saving…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
