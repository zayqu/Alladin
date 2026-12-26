import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { asList } from "@/utils/apiList.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import ImageUploadField from "@/components/ImageUploadField.jsx";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

const EditBrandPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [logoPreview, setLogoPreview] = React.useState("");
  const [form, setForm] = React.useState({ name: "", description: "", logo_path: "", is_active: true });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  React.useEffect(() => {
    api.get("/api/v1/admin/getBrands", { params: { per_page: 500 } })
      .then(({ data }) => {
        const b = asList(data.brands).find((x) => String(x.id) === String(id));
        if (b) {
          setForm({
            name: b.name ?? "",
            description: b.description ?? "",
            logo_path: b.logo_path ?? "",
            is_active: !!b.is_active,
          });
          setLogoPreview(resolveMediaUrl(b.logo_url ?? b.logo_path ?? ""));
        } else {
          toast.error("Brand not found");
          navigate("/catalogue/brands");
        }
      })
      .catch(() => toast.error("Failed to load brand"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateBrand/${id}`, form);
      toast.success("Brand updated");
      navigate("/catalogue/brands");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update brand"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-48"><div className="admin-spinner" /></div>;

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/catalogue/brands")} className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <h1 className="admin-page-title">Edit Brand</h1>
      </div>
      <div className="admin-card p-5 space-y-4">
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Brand Name</label>
          <input value={form.name} onChange={(e) => setField("name", e.target.value)}
            className="admin-input w-full" />
        </div>
        <ImageUploadField
          label="Brand logo"
          folder="brands"
          value={form.logo_path}
          previewUrl={logoPreview}
          onChange={(path, url) => {
            setField("logo_path", path);
            setLogoPreview(url);
          }}
        />
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Description</label>
          <textarea value={form.description} onChange={(e) => setField("description", e.target.value)}
            rows={3} className="admin-input w-full resize-none" />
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
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button onClick={() => navigate("/catalogue/brands")} className="admin-btn-outline">Cancel</button>
      </div>
    </div>
  );
};

export default EditBrandPage;
