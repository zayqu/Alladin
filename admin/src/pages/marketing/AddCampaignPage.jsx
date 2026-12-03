import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import { localInputToBackendDateTime } from "./campaignDatetime.js";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "ended", label: "Ended" },
];

export default function AddCampaignPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = React.useState(false);

  const [discounts, setDiscounts] = React.useState([]);
  const [coupons, setCoupons] = React.useState([]);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState("draft");
  const [marketingDiscountId, setMarketingDiscountId] = React.useState("");
  const [couponId, setCouponId] = React.useState("");
  const [startsAt, setStartsAt] = React.useState("");
  const [endsAt, setEndsAt] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const [dRes, cRes] = await Promise.all([
          api.get("/api/v1/admin/getMarketingDiscounts", { params: { per_page: 200 } }),
          api.get("/api/v1/admin/getCoupons", { params: { per_page: 200 } }),
        ]);
        setDiscounts(asList(dRes.data.discounts));
        setCoupons(asList(cRes.data.coupons));
      } catch {
        toast.error("Could not load discounts / coupons for linking");
      }
    })();
  }, []);

  const submit = async (e, forcedStatus) => {
    e?.preventDefault();
    if (!name.trim()) {
      toast.error("Campaign name is required");
      return;
    }

    const useStatus = forcedStatus ?? status;
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      status: useStatus,
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      marketing_discount_id: marketingDiscountId === "" ? null : Number(marketingDiscountId),
      coupon_id: couponId === "" ? null : Number(couponId),
      starts_at: localInputToBackendDateTime(startsAt),
      ends_at: localInputToBackendDateTime(endsAt),
    };

    setSaving(true);
    try {
      await api.post("/api/v1/admin/addCampaign", body);
      toast.success("Campaign created");
      navigate("/marketing/campaigns");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create campaign"));
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = (ev) => {
    void submit(ev, "draft");
  };

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/campaigns" className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">New Campaign</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Links catalogue discounts and coupons onto a dated campaign envelope.</p>
        </div>
      </div>

      <form
        onSubmit={(ev) => {
          void submit(ev);
        }}
        className="space-y-6"
      >
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">Basics</h2>
          <div className="grid gap-4">
            <div>
              <label className={lbl}>
                Name <span className="text-red-400">*</span>
              </label>
              <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring launch" />
            </div>
            <div>
              <label className={lbl}>Slug (optional)</label>
              <input className={`${FIELD} font-mono text-xs`} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="leave blank to derive from name" />
            </div>
            <div>
              <label className={lbl}>Description</label>
              <textarea className={`${FIELD} resize-none min-h-[88px]`} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>Status</label>
                <select className={FIELD} value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={lbl}>Linked marketing discount</label>
                <select className={FIELD} value={marketingDiscountId} onChange={(e) => setMarketingDiscountId(e.target.value)}>
                  <option value="">None</option>
                  {discounts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.type === "percentage" ? `${d.value}%` : `${d.value} TZS`})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className={lbl}>Linked coupon</label>
                <select className={FIELD} value={couponId} onChange={(e) => setCouponId(e.target.value)}>
                  <option value="">None</option>
                  {coupons.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code ?? `Coupon #${c.id}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">Schedule</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Start (local)</label>
              <input className={FIELD} type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>End (local)</label>
              <input className={FIELD} type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end flex-wrap">
          <Link to="/marketing/campaigns" className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-medium">
            Cancel
          </Link>
          <button type="button" disabled={saving} onClick={saveDraft} className="px-5 py-2.5 rounded-lg bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-100 text-sm font-medium disabled:opacity-50">
            Save as draft
          </button>
          <button type="submit" disabled={saving} className="admin-btn-primary text-sm disabled:opacity-50">
            {saving ? "Saving…" : "Create campaign"}
          </button>
        </div>
      </form>
    </div>
  );
}
