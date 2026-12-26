import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { asList } from "@/utils/apiList.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import ProductImageGalleryEditor from "@/components/ProductImageGalleryEditor.jsx";

const PricingFields = ({ form, setField, currencies }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-1">
      <label className="text-sm text-zinc-600 dark:text-zinc-400">Selling price</label>
      <input
        type="number"
        value={form.price}
        onChange={(e) => setField("price", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
      />
    </div>
    <div className="space-y-1">
      <label className="text-sm text-zinc-600 dark:text-zinc-400">Currency</label>
      <select
        value={form.currency_code}
        onChange={(e) => setField("currency_code", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
      >
        {currencies.map((c) => (
          <option key={c.id} value={c.code}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>
    </div>
    <div className="space-y-1">
      <label className="text-sm text-zinc-600 dark:text-zinc-400">Original price (optional)</label>
      <input
        type="number"
        value={form.original_price}
        onChange={(e) => setField("original_price", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        placeholder="Higher price before discount"
      />
    </div>
    <div className="space-y-1">
      <label className="text-sm text-zinc-600 dark:text-zinc-400">Original price currency</label>
      <select
        value={form.original_price_currency}
        onChange={(e) => setField("original_price_currency", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
      >
        <option value="">Same as selling price</option>
        {currencies.map((c) => (
          <option key={c.id} value={c.code}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>
    </div>
    <div className="space-y-1">
      <label className="text-sm text-zinc-600 dark:text-zinc-400">Stock quantity</label>
      <input
        type="number"
        value={form.stock_quantity}
        onChange={(e) => setField("stock_quantity", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
      />
    </div>
    <div className="space-y-1">
      <label htmlFor="minimum-order-quantity" className="text-sm text-zinc-600 dark:text-zinc-400">Minimum order quantity</label>
      <input
        id="minimum-order-quantity"
        type="number"
        min="1"
        max="999999999"
        step="1"
        value={form.minimum_order_quantity}
        onChange={(e) => setField("minimum_order_quantity", e.target.value)}
        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
      />
      <p className="text-xs text-zinc-500">Leave blank to use the minimum in the product description, or one unit if none is listed.</p>
    </div>
  </div>
);

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const currencies = useCurrencyStore((s) => s.list);
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);

  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [images, setImages] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [savingUrls, setSavingUrls] = React.useState(false);

  const [form, setForm] = React.useState({
    category_id: "",
    brand_id: "",
    name: "",
    description: "",
    price: "",
    currency_code: "USD",
    original_price: "",
    original_price_currency: "",
    stock_quantity: "0",
    minimum_order_quantity: "",
    status: "draft",
    sort_order: "0",
  });

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, brandRes] = await Promise.all([
        api.get(`/api/v1/admin/getProduct/${id}`),
        api.get("/api/v1/admin/getCategories", { params: { per_page: 500 } }),
        api.get("/api/v1/admin/getBrands", { params: { per_page: 500 } }),
      ]);
      const p = prodRes.data.product;
      setForm({
        category_id: String(p.category_id ?? ""),
        brand_id: String(p.brand_id ?? ""),
        name: p.name ?? "",
        description: p.description ?? "",
        price: String(p.price ?? ""),
        currency_code: p.currency_code ?? "TZS",
        original_price: String(p.original_price ?? ""),
        original_price_currency: p.original_price_currency ?? "",
        stock_quantity: String(p.stock_quantity ?? "0"),
        minimum_order_quantity: String(p.minimum_order_quantity ?? ""),
        status: p.status ?? "draft",
        sort_order: String(p.sort_order ?? "0"),
      });
      setImages(prodRes.data.images ?? []);

      setCategories(asList(catRes.data.categories));
      setBrands(asList(brandRes.data.brands));
    } catch {
      toast.error("Failed to load product");
      navigate("/catalogue/products");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  React.useEffect(() => {
    void fetchAll();
    void fetchCurrencies();
  }, [fetchAll, fetchCurrencies]);

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateProduct/${id}`, {
        ...form,
        category_id: Number(form.category_id),
        brand_id: form.brand_id ? Number(form.brand_id) : null,
        price: Number(form.price),
        original_price: form.original_price ? Number(form.original_price) : null,
        original_price_currency: form.original_price_currency || null,
        stock_quantity: Number(form.stock_quantity),
        minimum_order_quantity: form.minimum_order_quantity === "" ? null : Number(form.minimum_order_quantity),
        sort_order: Number(form.sort_order),
      });
      toast.success("Product updated");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update product"));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (file, { isPrimary } = {}) => {
    const fd = new FormData();
    fd.append("product_id", id);
    fd.append("image", file);
    fd.append("is_primary", (isPrimary ?? images.length === 0) ? "1" : "0");
    const { data } = await api.post("/api/v1/admin/uploadProductImage", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.image;
  };

  const handleUploadFiles = async (files) => {
    if (!files.length) return;
    setUploading(true);
    try {
      let count = images.length;
      for (const file of files) {
        const image = await handleUploadImage(file, { isPrimary: count === 0 });
        setImages((prev) => [...prev, image]);
        count += 1;
      }
      toast.success(files.length > 1 ? `${files.length} images uploaded` : "Image uploaded");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to upload image"));
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrls = async (imageUrls) => {
    setSavingUrls(true);
    try {
      const { data } = await api.post("/api/v1/admin/addProductImageUrls", {
        product_id: Number(id),
        image_urls: imageUrls,
      });
      if (data.images?.length) {
        setImages((prev) => [...prev, ...data.images]);
      }
      if (data.added > 0) {
        toast.success(`${data.added} image URL${data.added === 1 ? "" : "s"} added`);
      }
      if (data.skipped > 0) {
        toast.error(`${data.skipped} URL${data.skipped === 1 ? "" : "s"} skipped (invalid or duplicate)`);
      }
      if (data.warnings?.length) {
        data.warnings.forEach((warning) => toast.error(warning.message));
      }
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to save image URLs"));
      throw e;
    } finally {
      setSavingUrls(false);
    }
  };

  const handleDeleteImage = async (imgId) => {
    try {
      await api.delete(`/api/v1/admin/deleteProductImage/${imgId}`);
      setImages((prev) => prev.filter((i) => i.id !== imgId));
    } catch {
      toast.error("Failed to delete image");
    }
  };

  const handleSetColor = async (imgId, color) => {
    try {
      const { data } = await api.put(`/api/v1/admin/setProductImageColor/${imgId}`, { color });
      setImages((prev) => prev.map((i) => (i.id === imgId ? { ...i, color: data.color } : i)));
      toast.success(data.color ? `Photo marked ${data.color}` : "Colour removed");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to save the colour"));
    }
  };

  const handleSetPrimary = async (imgId) => {
    try {
      await api.put(`/api/v1/admin/setProductImagePrimary/${imgId}`);
      setImages((prev) => prev.map((i) => ({ ...i, is_primary: i.id === imgId })));
      toast.success("Primary image updated");
    } catch {
      toast.error("Failed to update primary image");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/catalogue/products")}
          className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Product</h1>
          <p className="text-sm text-zinc-500 mt-1">{form.name}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Basic Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1 md:col-span-2">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Product Name</label>
            <input
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Category</label>
            <select
              value={form.category_id}
              onChange={(e) => setField("category_id", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Brand</label>
            <select
              value={form.brand_id}
              onChange={(e) => setField("brand_id", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            >
              <option value="">No brand</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Status</label>
            <select
              value={form.status}
              onChange={(e) => setField("status", e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-zinc-600 dark:text-zinc-400">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={4}
            className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Pricing &amp; Stock</h2>
        <PricingFields form={form} setField={setField} currencies={currencies} />
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Product images</h2>
        <ProductImageGalleryEditor
          images={images}
          uploading={uploading}
          savingUrls={savingUrls}
          onUploadFiles={(files) => void handleUploadFiles(files)}
          onAddUrls={(urls) => handleAddImageUrls(urls)}
          onDelete={(imgId) => void handleDeleteImage(imgId)}
          onSetPrimary={(imgId) => void handleSetPrimary(imgId)}
          onSetColor={(imgId, color) => void handleSetColor(imgId, color)}
        />
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="admin-btn-primary transition-colors disabled:opacity-50 text-sm"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button
          onClick={() => navigate("/catalogue/products")}
          className="px-6 py-2.5 text-zinc-500 hover:text-zinc-700 font-medium text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default EditProductPage;
