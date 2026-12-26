import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import ImageUploadField from "@/components/ImageUploadField.jsx";

const AddBrandPage = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = React.useState(false);
  const [logoPreview, setLogoPreview] = React.useState("");
  const [form, setForm] = React.useState({ name: "", description: "", logo_path: "", is_active: true });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSave = async () => {
    if (!form.name) { toast.error("Brand name is required"); return; }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addBrand", form);
      toast.success("Brand created");
      navigate("/catalogue/brands");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to create brand"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/catalogue/brands")} className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <h1 className="admin-page-title">Add Brand</h1>
      </div>
      <div className="admin-card p-5 space-y-4">
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Brand Name *</label>
          <input value={form.name} onChange={(e) => setField("name", e.target.value)}
            className="admin-input w-full"
            placeholder="e.g. Samsung" />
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
          {saving ? "Saving..." : "Save Brand"}
        </button>
        <button onClick={() => navigate("/catalogue/brands")} className="admin-btn-outline">Cancel</button>
      </div>
    </div>
  );
};

export default AddBrandPage;
