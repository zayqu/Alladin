import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { confirm } from "@/hooks/confirm.js";

const EditReturnPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [ret, setRet] = React.useState(null);
  const [status, setStatus] = React.useState("pending");
  const [reason, setReason] = React.useState("");
  const [adminNotes, setAdminNotes] = React.useState("");

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getReturn/${id}`);
        const r = data.return;
        if (!r) throw new Error("missing");
        if (!cancel) {
          setRet(r);
          setStatus(r.status ?? "pending");
          setReason(r.reason ?? "");
          setAdminNotes(r.admin_notes ?? "");
        }
      } catch {
        toast.error("Return not found");
        navigate("/orders/returns");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateReturn/${id}`, {
        status,
        reason: reason.trim(),
        admin_notes: adminNotes.trim() || null,
      });
      toast.success("Return updated");
      navigate("/orders/returns");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const destroy = async () => {
    const ok = await confirm({
      title: "Delete return?",
      message: "This removes the return ticket permanently.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteReturn/${id}`);
      toast.success("Deleted");
      navigate("/orders/returns");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete"));
    }
  };

  if (loading || !ret) {
    return (
      <div className="p-6 flex justify-center pt-24">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/orders/returns"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit return #{ret.id}</h1>
          <p className="text-sm text-zinc-500 mt-1 font-mono text-brand">{ret.order_number}</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Customer</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{ret.customer_name}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Product snapshot</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{ret.product_name ?? "—"}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Status</label>
            <select
              value={status}
              onChange={(ev) => setStatus(ev.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Reason</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(ev) => setReason(ev.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Admin notes</label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(ev) => setAdminNotes(ev.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
            />
          </div>

          <Link
            to={`/orders/view/${ret.order_id}`}
            className="inline-block text-sm text-brand hover:text-brand/80"
          >
            Open parent order →
          </Link>
        </div>

        <div className="flex flex-wrap gap-3 justify-between">
          <button
            type="button"
            onClick={() => void destroy()}
            className="px-5 py-2.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
          >
            Delete
          </button>
          <div className="flex gap-3 ml-auto">
            <Link
              to="/orders/returns"
              className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              type="submit"
              className="admin-btn-primary text-sm transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default EditReturnPage;
