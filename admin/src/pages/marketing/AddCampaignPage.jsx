import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import { localInputToBackendDateTime } from "./campaignDatetime.js";

const FIELD =
  "admin-input w-full";

const lbl = "admin-label";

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
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/campaigns" className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">New Campaign</h1>
          <p className="admin-page-subtitle">Run a discount or coupon between two dates</p>
        </div>
      </div>

      <form
        onSubmit={(ev) => {
          void submit(ev);
        }}
        className="space-y-6"
      >
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">Basics</h2>
          <div className="grid gap-4">
            <div>
              <label className={lbl}>
                Name <span className="text-red-400">*</span>
              </label>
              <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring launch" />
            </div>
            <div>
              <label className={lbl}>Web name (optional)</label>
              <input className={`${FIELD} font-mono text-xs`} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="made from the name if left empty" />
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

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">Schedule</h2>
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
          <Link to="/marketing/campaigns" className="admin-btn-outline">
            Cancel
          </Link>
          <button type="button" disabled={saving} onClick={saveDraft} className="admin-btn-outline">
            Save as draft
          </button>
          <button type="submit" disabled={saving} className="admin-btn-primary">
            {saving ? "Saving…" : "Create campaign"}
          </button>
        </div>
      </form>
    </div>
  );
}
