import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import ImageUploadField from "@/components/ImageUploadField.jsx";
import BannerDestinationSelect from "@/components/BannerDestinationSelect.jsx";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

const PLACEMENTS = [
  { value: "home_hero", label: "Homepage hero" },
  { value: "category_banner", label: "Category banner" },
  { value: "sidebar", label: "Sidebar" },
  { value: "popup", label: "Popup" },
  { value: "footer", label: "Footer" },
];

const dateOnlyFromApi = (s) => {
  if (!s) return "";
  const d = String(s).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
};

export default function EditBannerPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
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

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/api/v1/admin/getBanner/${id}`);
      const b = data.banner;
      setTitle(b.title ?? "");
      setSubtitle(b.subtitle ?? "");
      setImageUrl(b.image_url ?? "");
      setLinkUrl(b.link_url ?? "");
      setButtonLabel(b.button_label ?? "");
      setPlacement(b.placement && PLACEMENTS.some((x) => x.value === b.placement) ? b.placement : "home_hero");
      setSortOrder(String(b.sort_order ?? 0));
      setIsActive(Boolean(b.is_active));
      setStartsAt(dateOnlyFromApi(b.starts_at));
      setEndsAt(dateOnlyFromApi(b.ends_at));
    } catch {
      toast.error("Banner not found");
      navigate("/marketing/banners");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      toast.error("Title and image URL are required");
      return;
    }
    const body = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      image_url: imageUrl.trim(),
      link_url: linkUrl.trim() || null,
      button_label: buttonLabel.trim() || null,
      placement,
      sort_order: sortOrder === "" ? 0 : Number(sortOrder),
      is_active: isActive,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
    };

    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateBanner/${id}`, body);
      toast.success("Banner saved");
      navigate("/marketing/banners");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save banner"));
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
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/marketing/banners" className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Banner</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Banner #{id}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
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
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">Content</h2>
          <div className="grid gap-4">
            <div>
              <label className={lbl}>Title</label>
              <input className={FIELD} value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Subtitle</label>
              <input className={FIELD} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>CTA label</label>
                <input className={FIELD} value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} />
              </div>
              <div>
                <BannerDestinationSelect value={linkUrl} onChange={setLinkUrl} label="CTA destination" />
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
            />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Placement &amp; lifecycle
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={lbl}>Placement</label>
              <select className={FIELD} value={placement} onChange={(e) => setPlacement(e.target.value)}>
                {PLACEMENTS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-zinc-500 mt-1">
                {placement === "home_hero" && "Shows on homepage (web + mobile) — hero carousel above featured products."}
                {placement === "category_banner" && "Shows at the top of the Categories page (web + mobile)."}
                {placement === "sidebar" && "Shows in the product listing sidebar on desktop; top strip on mobile Shop."}
                {placement === "popup" && "Shows once per visit as a dismissible popup (web + mobile)."}
                {placement === "footer" && "Shows in the site footer on web; promo strip at bottom of mobile home."}
              </p>
            </div>
            <div>
              <label className={lbl}>Sort order</label>
              <input className={FIELD} type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 pt-7">
              <input id="eb-act" type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="eb-act" className="text-sm text-zinc-600 dark:text-zinc-400">
                Active
              </label>
            </div>
            <div>
              <label className={lbl}>Start</label>
              <input className={FIELD} type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div>
              <label className={lbl}>End</label>
              <input className={FIELD} type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link to="/marketing/banners" className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-medium">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="admin-btn-primary text-sm disabled:opacity-50">
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
