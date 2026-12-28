import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const AddUserPage = () => {
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [roles, setRoles] = React.useState([]);

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "staff",
    country_code: "",
    phone: "",
  });

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getPanelRoles");
        if (cancel) return;
        setRoles(Array.isArray(data.roles) ? data.roles : []);
      } catch {
        toast.error("Could not load roles");
      }
    })();
    return () => { cancel = true; };
  }, []);
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.country_code.trim()) payload.country_code = form.country_code.trim();
      if (form.phone.trim()) payload.phone = form.phone.trim();

      await api.post("/api/v1/admin/addAdminUser", payload);
      toast.success("Team member created");
      navigate("/settings/users");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create user"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/settings/users"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Add team member</h1>
          <p className="admin-page-subtitle">Creates sign-in credentials for this admin panel.</p>
        </div>
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Profile
          </h2>
          <div>
            <label className="admin-label">
              Full name <span className="text-red-400">*</span>
            </label>
            <input
              required
              value={form.name}
              onChange={(ev) => setField("name", ev.target.value)}
              className="admin-input w-full"
              placeholder="Full name"
            />
          </div>
          <div>
            <label className="admin-label">
              Email <span className="text-red-400">*</span>
            </label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(ev) => setField("email", ev.target.value)}
              className="admin-input w-full"
              placeholder="user@yourstore.local"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Country code</label>
              <input
                value={form.country_code}
                onChange={(ev) => setField("country_code", ev.target.value)}
                className="admin-input w-full"
                placeholder="+ country code"
              />
            </div>
            <div>
              <label className="admin-label">Phone</label>
              <input
                value={form.phone}
                onChange={(ev) => setField("phone", ev.target.value)}
                className="admin-input w-full"
                placeholder="712 000 000"
              />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Role
          </h2>
          <div>
            <label className="admin-label">
              Panel role <span className="text-red-400">*</span>
            </label>
            <select
              value={form.role}
              onChange={(ev) => setField("role", ev.target.value)}
              className="admin-input w-full"
            >
              {(roles.length ? roles : [{ name: "admin", label: "Administrator" }, { name: "manager", label: "Manager" }, { name: "staff", label: "Staff" }]).map(
                (r) => (
                  <option key={r.name} value={r.name}>
                    {r.label ?? r.name}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Password
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  required
                  type={showPwd ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(ev) => setField("password", ev.target.value)}
                  className="admin-input w-full pr-11 pr-11"
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {!showPwd ? <EyeIcon className="w-4 h-4" /> : <EyeSlashIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="admin-label">
                Confirm password <span className="text-red-400">*</span>
              </label>
              <input
                required
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(ev) => setField("confirmPassword", ev.target.value)}
                className="admin-input w-full"
                placeholder="Repeat password"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link
            to="/settings/users"
            className="admin-btn-outline"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary"
          >
            {saving ? "Saving…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddUserPage;
