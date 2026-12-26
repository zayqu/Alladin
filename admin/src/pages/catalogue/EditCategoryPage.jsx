import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { asList } from "@/utils/apiList.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import ImageUploadField from "@/components/ImageUploadField.jsx";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

const EditCategoryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [imagePreview, setImagePreview] = React.useState("");
  const [parentOptions, setParentOptions] = React.useState([]);
  const [form, setForm] = React.useState({ parent_id: "", name: "", description: "", image_path: "", sort_order: "0", is_active: true });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  React.useEffect(() => {
    api.get("/api/v1/admin/getCategories", { params: { per_page: 500 } })
      .then(({ data }) => {
        const all = asList(data.categories);
        const c = all.find((x) => String(x.id) === String(id));
        if (c) {
          const path = c.image_path ?? "";
          setForm({
            parent_id: c.parent_id ? String(c.parent_id) : "",
            name: c.name ?? "",
            description: c.description ?? "",
            image_path: path,
            sort_order: String(c.sort_order ?? 0),
            is_active: !!c.is_active,
          });
          setImagePreview(resolveMediaUrl(c.image_url ?? c.image ?? path));
          // Only top-level categories can be a parent, and a category can't be its own parent.
          setParentOptions(all.filter((x) => !x.parent_id && String(x.id) !== String(id)));
        } else {
          toast.error("Category not found");
          navigate("/catalogue/categories");
        }
      })
      .catch(() => toast.error("Failed to load category"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateCategory/${id}`, {
        ...form,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        sort_order: Number(form.sort_order),
      });
      toast.success("Category updated");
      navigate("/catalogue/categories");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update category"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-48"><div className="admin-spinner" /></div>;

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/catalogue/categories")} className="admin-icon-btn shrink-0">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <h1 className="admin-page-title">Edit Category</h1>
      </div>

      <div className="admin-card p-5 space-y-4">
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Name</label>
          <input value={form.name} onChange={(e) => setField("name", e.target.value)}
            className="admin-input w-full" />
        </div>
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Parent category</label>
          <select value={form.parent_id} onChange={(e) => setField("parent_id", e.target.value)}
            className="admin-input w-full">
            <option value="">None — this is a top-level category</option>
            {parentOptions.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Description</label>
          <textarea value={form.description} onChange={(e) => setField("description", e.target.value)}
            rows={3} className="admin-input w-full resize-none" />
        </div>
        <ImageUploadField
          label="Cover image"
          folder="categories"
          value={form.image_path}
          previewUrl={imagePreview}
          onChange={(path, url) => {
            setField("image_path", path);
            setImagePreview(url);
          }}
        />
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Sort Order</label>
            <input type="number" value={form.sort_order} onChange={(e) => setField("sort_order", e.target.value)}
              className="admin-input w-full" />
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
      </div>

      <div className="flex gap-3">
        <button onClick={handleSave} disabled={saving}
          className="admin-btn-primary">
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button onClick={() => navigate("/catalogue/categories")} className="admin-btn-outline">Cancel</button>
      </div>
    </div>
  );
};

export default EditCategoryPage;
