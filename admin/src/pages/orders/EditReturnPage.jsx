import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { confirm } from "@/hooks/confirm.js";
import { exactTzs } from "@shared/settlement.js";

const EditReturnPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [ret, setRet] = React.useState(null);
  const [status, setStatus] = React.useState("pending");
  const [reason, setReason] = React.useState("");
  const [quantity, setQuantity] = React.useState("");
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
          setQuantity(String(r.quantity ?? ""));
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
        ...(ret.ordered_quantity ? { quantity: Number(quantity) } : {}),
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
      <div className="flex justify-center pt-24">
        <div className="admin-spinner" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/orders/returns"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Edit return #{ret.id}</h1>
          <p className="admin-page-subtitle">{ret.order_number}</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Customer</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{ret.customer_name}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Product snapshot</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{ret.product_name ?? "—"}</p>
              {ret.product_image ? <img src={ret.product_image} alt="" className="mt-2 h-20 w-20 rounded-lg border border-zinc-200 bg-white object-contain dark:border-zinc-700" /> : null}
              {ret.quantity ? <p className="mt-1 text-zinc-600 dark:text-zinc-300">{ret.quantity}{ret.ordered_quantity ? ` of ${ret.ordered_quantity} pieces, ${exactTzs(ret.unit_price_tzs)} each` : " pieces"}</p> : null}
            </div>
          </div>

          <div>
            <label className="admin-label">Status</label>
            <select
              value={status}
              onChange={(ev) => setStatus(ev.target.value)}
              className="admin-input w-full"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {ret.ordered_quantity ? (
            <div>
              <label htmlFor="return-quantity" className="admin-label">Pieces</label>
              <input id="return-quantity" type="number" min={1} max={ret.ordered_quantity} step={1} required value={quantity} onChange={(ev) => setQuantity(ev.target.value)} className="admin-input w-full" />
            </div>
          ) : null}

          <div>
            <label className="admin-label">Reason</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(ev) => setReason(ev.target.value)}
              className="admin-input w-full resize-none"
            />
          </div>

          <div>
            <label className="admin-label">Admin notes</label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(ev) => setAdminNotes(ev.target.value)}
              className="admin-input w-full resize-none"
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
              className="admin-btn-outline"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              type="submit"
              className="admin-btn-primary"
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
