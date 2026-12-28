import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

const AddCustomerPage = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = React.useState([]);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    country_code: "",
    phone: "",
    customer_group_id: "",
    password: "",
    confirmPassword: "",
  });

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getCustomerGroups", { params: { per_page: 200 } });
        if (!cancel) setGroups(asList(data.groups));
      } catch {
        /* dropdown stays empty */
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!form.phone.trim()) {
      toast.error("Phone is required");
      return;
    }
    if (!form.password || form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const gid = form.customer_group_id ? Number(form.customer_group_id) : null;
      const { data } = await api.post("/api/v1/admin/addCustomer", {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        country_code: form.country_code.trim(),
        phone: form.phone.trim(),
        password: form.password,
        ...(gid ? { customer_group_id: gid } : {}),
      });
      toast.success("Customer created");
      if (data.customer?.id) navigate(`/customers/edit/${data.customer.id}`);
      else navigate("/customers/all");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Failed to create customer"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-4">
        <Link
          to="/customers/all"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Add Customer</h1>
          <p className="admin-page-subtitle">They sign in to the shop with their phone number</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Full name *</label>
            <input
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              className="admin-input w-full"
              placeholder="Full name"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">
              Email <span className="text-zinc-500">(optional — auto-generated if empty)</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              className="admin-input w-full"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1 col-span-1">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Code *</label>
              <input
                value={form.country_code}
                onChange={(e) => setField("country_code", e.target.value)}
                className="admin-input w-full"
                placeholder="+"
                required
              />
            </div>
            <div className="space-y-1 col-span-2">
              <label className="text-sm text-zinc-600 dark:text-zinc-400">Phone *</label>
              <input
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                className="admin-input w-full font-mono"
                placeholder="7XXXXXXXX"
              />
            </div>
          </div>
          <div className="space-y-1">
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
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Password *</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              className="admin-input w-full"
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-zinc-600 dark:text-zinc-400">Confirm password *</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setField("confirmPassword", e.target.value)}
              className="admin-input w-full"
              autoComplete="new-password"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="admin-btn-primary"
          >
            {saving ? "Creating..." : "Create customer"}
          </button>
          <Link to="/customers/all" className="admin-btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
};

export default AddCustomerPage;
