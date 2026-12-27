import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { serverDate } from "@shared/serverTime.js";

const EditReviewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [meta, setMeta] = React.useState({ product_name: "", customer_name: "", created_at: "" });
  const [form, setForm] = React.useState({
    rating: 5,
    title: "",
    body: "",
    is_approved: false,
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/api/v1/admin/getReview/${id}`);
        const r = data.review;
        if (!r || cancelled) return;
        setMeta({
          product_name: r.product_name ?? "",
          customer_name: r.customer_name ?? "",
          created_at: r.created_at ?? "",
        });
        setForm({
          rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
          title: r.title ?? "",
          body: r.body ?? "",
          is_approved: !!r.is_approved,
        });
      } catch {
        if (!cancelled) {
          toast.error("Failed to load review");
          navigate("/customers/reviews");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateReview/${id}`, {
        rating: form.rating,
        title: form.title.trim() || null,
        body: form.body.trim() || null,
        is_approved: form.is_approved,
      });
      toast.success("Review saved");
      navigate("/customers/reviews");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Failed to save review"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="admin-spinner" />
      </div>
    );
  }

  const initial = (meta.customer_name || "?").charAt(0).toUpperCase();

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-4">
        <Link
          to="/customers/reviews"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Edit Review</h1>
          <p className="admin-page-subtitle">Change what the shop shows</p>
        </div>
      </div>

      <div className="admin-card p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-sm">
          {initial}
        </div>
        <div>
          <p className="text-zinc-900 dark:text-zinc-100 font-semibold">{meta.customer_name}</p>
          <p className="text-xs text-zinc-500">
            Product: {meta.product_name}
            {meta.created_at && ` · ${serverDate(meta.created_at).toLocaleDateString()}`}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Review content
          </h2>
          <div>
            <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-2">Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rating: i }))}
                  className={`text-2xl transition-transform hover:scale-110 ${i <= form.rating ? "text-brand" : "text-zinc-600"}`}
                >
                  ★
                </button>
              ))}
              <span className="text-sm text-zinc-500 ml-2">{form.rating} / 5</span>
            </div>
          </div>
          <div>
            <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1.5">Title</label>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="admin-input w-full"
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1.5">Review text</label>
            <textarea
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              rows={5}
              className="admin-input w-full resize-none"
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-600 dark:text-zinc-400 mb-1.5">Visibility</label>
            <select
              value={form.is_approved ? "1" : "0"}
              onChange={(e) => setForm((f) => ({ ...f, is_approved: e.target.value === "1" }))}
              className="admin-input w-full"
            >
              <option value="0">Pending (hidden on shop)</option>
              <option value="1">Approved (visible on shop)</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <Link to="/customers/reviews" className="admin-btn-outline">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="admin-btn-primary"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditReviewPage;
