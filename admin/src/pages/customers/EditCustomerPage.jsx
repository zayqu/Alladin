import React from "react";
import StatusBadge from "@/components/StatusBadge.jsx";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

const EditCustomerPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [orders, setOrders] = React.useState([]);
  const [meta, setMeta] = React.useState({ order_count: 0, total_spent_tzs: 0 });
  const [groups, setGroups] = React.useState([]);
  const [apiGroupName, setApiGroupName] = React.useState("");

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    country_code: "",
    phone: "",
    customer_group_id: "",
    password: "",
  });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      let groupsList = [];
      try {
        const grpRes = await api.get("/api/v1/admin/getCustomerGroups", { params: { per_page: 200 } });
        groupsList = asList(grpRes.data.groups);
      } catch {
        /* groups dropdown optional */
      }
      const { data } = await api.get(`/api/v1/admin/getCustomer/${id}`);
      const c = data.customer;
      if (!c) {
        toast.error("Customer not found");
        navigate("/customers/all");
        return;
      }
      setGroups(groupsList);
      setApiGroupName(c.customer_group_name ?? "");
      setForm({
        name: c.name ?? "",
        email: c.email ?? "",
        country_code: c.country_code ?? "",
        phone: c.phone ?? "",
        customer_group_id: c.customer_group_id != null ? String(c.customer_group_id) : "",
        password: "",
      });
      setOrders(data.orders ?? []);
      setMeta({
        order_count: data.order_count ?? 0,
        total_spent_tzs: data.total_spent_tzs ?? 0,
      });
    } catch {
      toast.error("Failed to load customer");
      navigate("/customers/all");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        email: form.email.trim(),
        country_code: form.country_code.trim(),
        phone: form.phone.trim(),
        customer_group_id: form.customer_group_id ? Number(form.customer_group_id) : null,
      };
      if (form.password.trim()) body.password = form.password.trim();
      await api.put(`/api/v1/admin/updateCustomer/${id}`, body);
      toast.success("Customer updated");
      navigate("/customers/all");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Failed to update customer"));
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

  const initial = form.name.trim().charAt(0).toUpperCase() || "?";
  const selectedGroupName = form.customer_group_id
    ? groups.find((g) => String(g.id) === String(form.customer_group_id))?.name ?? apiGroupName
    : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-4">
        <Link
          to="/customers/all"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Edit Customer</h1>
          <p className="admin-page-subtitle">Change this customer’s details</p>
        </div>
      </div>

      <div className="admin-card p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-xl">
          {initial}
        </div>
        <div>
          <p className="text-zinc-900 dark:text-zinc-100 font-semibold">{form.name || "Customer"}</p>
          <p className="text-sm text-zinc-500">{form.email}</p>
          {(selectedGroupName || form.customer_group_id) && (
            <p className="text-xs text-zinc-400 mt-0.5">
              Group: {selectedGroupName || `#${form.customer_group_id}`}
            </p>
          )}
          <p className="text-xs text-zinc-400 mt-0.5">
            {meta.order_count} orders · {formatMoneyTzs(meta.total_spent_tzs)} lifetime
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Account
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Full name *</label>
              <input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                className="admin-input w-full"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                className="admin-input w-full"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Country code</label>
              <input
                value={form.country_code}
                onChange={(e) => setField("country_code", e.target.value)}
                placeholder="+ country code"
                className="admin-input w-full"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                className="admin-input w-full"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Customer group</label>
              <select
                value={form.customer_group_id}
                onChange={(e) => setField("customer_group_id", e.target.value)}
                className="admin-input w-full"
              >
                <option value="">None</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">
                New password <span className="text-zinc-500">(leave blank to keep)</span>
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
                autoComplete="new-password"
                className="admin-input w-full"
              />
            </div>
          </div>
        </div>

        {orders.length > 0 && (
          <div className="admin-card overflow-x-auto">
            <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
              Recent orders
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th className="text-left px-4 py-2 text-zinc-500">Order</th>
                  <th className="text-left px-4 py-2 text-zinc-500">Total</th>
                  <th className="text-left px-4 py-2 text-zinc-500">Status</th>
                  <th className="text-right px-4 py-2 text-zinc-500" />
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-300">{o.order_number}</td>
                    <td className="px-4 py-2 text-zinc-900 dark:text-zinc-100 font-medium">{formatMoneyTzs(o.total_tzs)}</td>
                    <td className="px-4 py-2"><StatusBadge status={o.order_status} /></td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        to={`/orders/view/${o.id}`}
                        className="text-brand hover:text-brand text-xs font-medium"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="admin-btn-primary"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
          <Link to="/customers/all" className="admin-btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
};

export default EditCustomerPage;
