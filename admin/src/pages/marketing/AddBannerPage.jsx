import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import ImageUploadField from "@/components/ImageUploadField.jsx";
import BannerDestinationSelect from "@/components/BannerDestinationSelect.jsx";

const FIELD =
  "admin-input w-full";

const lbl = "admin-label";

const PLACEMENTS = [
  { value: "home_hero", label: "Homepage hero" },
  { value: "category_banner", label: "Category banner" },
  { value: "sidebar", label: "Sidebar" },
  { value: "popup", label: "Popup" },
  { value: "footer", label: "Footer" },
];

export default function AddBannerPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [buttonLabel, setButtonLabel] = React.useState("");
  const [placement, setPlacement] = React.useState("home_hero");
  const [sortOrder, setSortOrder] = React.useState("0");
  const [isActive, setIsActive] = React.useState(true);
  const [startsAt, setStartsAt] = React.useState("");
  const [endsAt, setEndsAt] = React.useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!imageUrl.trim()) {
      toast.error("Banner image is required — upload an image");
      return;
    }

    const body = {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      image_url: imageUrl.trim(),
      link_url: linkUrl.trim() || undefined,
      button_label: buttonLabel.trim() || undefined,
      placement,
      sort_order: sortOrder === "" ? 0 : Number(sortOrder),
      is_active: isActive,
      starts_at: startsAt || undefined,
      ends_at: endsAt || undefined,
    };

    setSaving(true);
    try {
      await api.post("/api/v1/admin/addBanner", body);
      toast.success("Banner published");
      navigate("/marketing/banners");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create banner"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/banners" className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Add Banner</h1>
          <p className="admin-page-subtitle">A picture or offer for the shop</p>
        </div>
      </div>

      <div className="admin-card overflow-x-auto">
        <div className="h-44 relative bg-zinc-800 overflow-hidden flex items-center justify-center">
          {imageUrl.trim() ? (
            <img
              src={imageUrl.trim()}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-85"
              onError={(ev) => {
                ev.currentTarget.style.display = "none";
              }}
            />
          ) : null}
          <div className="relative z-[1] text-center px-6 max-w-lg">
            <p className="text-white font-bold text-xl drop-shadow">{title.trim() || "Banner title"}</p>
            {subtitle.trim() ? <p className="text-white/80 text-sm mt-1 drop-shadow">{subtitle.trim()}</p> : null}
            {buttonLabel.trim() ? (
              <span className="inline-block mt-3 px-4 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-lg">
                {buttonLabel.trim()}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">Content</h2>
          <div className="grid gap-4">
            <div>
              <label className={lbl}>
                Title <span className="text-red-400">*</span>
              </label>
              <input className={FIELD} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Summer sale headline" />
            </div>
            <div>
              <label className={lbl}>Subtitle</label>
              <input className={FIELD} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Supporting line under the headline" />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>CTA button label</label>
                <input className={FIELD} value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} placeholder="Shop now" />
              </div>
              <div>
                <BannerDestinationSelect value={linkUrl} onChange={setLinkUrl} />
              </div>
            </div>
            <ImageUploadField
              label="Banner image"
              folder="banners"
              storeAs="url"
              value={imageUrl}
              previewUrl={imageUrl}
              onChange={(url) => setImageUrl(url)}
              required
              hint="Upload a wide hero image (recommended 1600×600 or similar)."
            />
          </div>
        </div>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Placement &amp; lifecycle
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={lbl}>Placement</label>
              <select className={FIELD} value={placement} onChange={(e) => setPlacement(e.target.value)}>
                {PLACEMENTS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label} ({p.value})
                  </option>
                ))}
              </select>
              <p className="text-xs text-zinc-500 mt-1">
                {placement === "home_hero" && "Homepage hero carousel (web + mobile)."}
                {placement === "category_banner" && "Categories page banner (web + mobile)."}
                {placement === "sidebar" && "Product listing sidebar / mobile shop strip."}
                {placement === "popup" && "Dismissible popup once per visit."}
                {placement === "footer" && "Footer promo strip."}
              </p>
            </div>
            <div>
              <label className={lbl}>Sort order</label>
              <input className={FIELD} type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 pt-7">
              <input id="b-active" type="checkbox" className="rounded border-zinc-500" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="b-active" className="text-sm text-zinc-600 dark:text-zinc-400">
                Active now
              </label>
            </div>
            <div>
              <label className={lbl}>Start (date)</label>
              <input className={FIELD} type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>End (date)</label>
              <input className={FIELD} type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link to="/marketing/banners" className="admin-btn-outline">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="admin-btn-primary">
            {saving ? "Saving…" : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}
