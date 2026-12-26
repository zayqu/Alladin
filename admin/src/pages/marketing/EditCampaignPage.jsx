import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import { backendDateTimeToLocalInput, localInputToBackendDateTime } from "./campaignDatetime.js";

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

export default function EditCampaignPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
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

  const loadLists = React.useCallback(async () => {
    try {
      const [dRes, cRes] = await Promise.all([
        api.get("/api/v1/admin/getMarketingDiscounts", { params: { per_page: 200 } }),
        api.get("/api/v1/admin/getCoupons", { params: { per_page: 200 } }),
      ]);
      setDiscounts(asList(dRes.data.discounts));
      setCoupons(asList(cRes.data.coupons));
    } catch {
      toast.error("Could not load discounts / coupons");
    }
  }, []);

  const loadCampaign = React.useCallback(async () => {
    setLoading(true);
    try {
      await loadLists();
      const { data } = await api.get(`/api/v1/admin/getCampaign/${id}`);
      const c = data.campaign;
      const rawStatus = String(c.status || "draft").toLowerCase();

      const safeStatus =
        rawStatus === "completed" ? "ended" : STATUSES.some((st) => st.value === rawStatus) ? rawStatus : "draft";

      setName(c.name ?? "");
      setSlug(c.slug ?? "");
      setDescription(c.description ?? "");
      setStatus(safeStatus);
      setMarketingDiscountId(c.marketing_discount_id != null ? String(c.marketing_discount_id) : "");
      setCouponId(c.coupon_id != null ? String(c.coupon_id) : "");
      setStartsAt(backendDateTimeToLocalInput(c.starts_at));
      setEndsAt(backendDateTimeToLocalInput(c.ends_at));
    } catch {
      toast.error("Campaign not found");
      navigate("/marketing/campaigns");
    } finally {
      setLoading(false);
    }
  }, [id, loadLists, navigate]);

  React.useEffect(() => {
    void loadCampaign();
  }, [loadCampaign]);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name required");
      return;
    }

    const body = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      status,
      marketing_discount_id: marketingDiscountId === "" ? null : Number(marketingDiscountId),
      coupon_id: couponId === "" ? null : Number(couponId),
      starts_at: localInputToBackendDateTime(startsAt) ?? null,
      ends_at: localInputToBackendDateTime(endsAt) ?? null,
    };

    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateCampaign/${id}`, body);
      toast.success("Campaign saved");
      navigate("/marketing/campaigns");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <div className="admin-spinner" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/campaigns" className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Edit Campaign</h1>
          <p className="admin-page-subtitle">Change dates, discount or coupon</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">Basics</h2>
          <div className="grid gap-4">
            <div>
              <label className={lbl}>Name</label>
              <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Web name</label>
              <input className={`${FIELD} font-mono text-xs`} value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Description</label>
              <textarea className={`${FIELD} resize-none min-h-[88px]`} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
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
                <label className={lbl}>Marketing discount</label>
                <select className={FIELD} value={marketingDiscountId} onChange={(e) => setMarketingDiscountId(e.target.value)}>
                  <option value="">None</option>
                  {discounts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={lbl}>Coupon</label>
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
              <label className={lbl}>Start</label>
              <input className={FIELD} type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>End</label>
              <input className={FIELD} type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link to="/marketing/campaigns" className="admin-btn-outline">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="admin-btn-primary">
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
