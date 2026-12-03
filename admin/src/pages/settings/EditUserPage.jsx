import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import UserRightsEditor from "@/components/UserRightsEditor.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useUserStore } from "@/stores/userStore.js";
import { usePermissionStore } from "@/stores/permissionStore.js";

const AVATAR_HUE_POOL = ["#f59e0b", "#3b82f6", "#10b981", "#8b5cf6", "#6b7280"];

const EditUserPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const authUserId = useUserStore((s) => s.user?.id);
  const setFromPayload = usePermissionStore((s) => s.setFromPayload);
  const refreshPermissions = usePermissionStore((s) => s.refreshPermissions);

  const [loading, setLoading] = React.useState(true);
  const [showPwd, setShowPwd] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [syncingRights, setSyncingRights] = React.useState(false);
  const rightsSyncTimer = React.useRef(null);
  const isSelf = authUserId != null && Number(authUserId) === Number(id);
  const [roles, setRoles] = React.useState([]);
  const [rights, setRights] = React.useState([]);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    role: "staff",
    country_code: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const applyPermissionsResponse = (data) => {
    if (Array.isArray(data?.menus) && Array.isArray(data?.rights)) {
      setFromPayload(data);
    } else {
      void refreshPermissions();
    }
  };

  const persistRights = React.useCallback(
    async (nextRights, { silent = false } = {}) => {
      const { data } = await api.put(`/api/v1/admin/updateUserRights/${id}`, {
        rights: nextRights,
      });
      if (isSelf) {
        applyPermissionsResponse(data);
      }
      if (!silent) {
        toast.success("Access updated");
      }
      return data;
    },
    [id, isSelf, setFromPayload, refreshPermissions]
  );

  const handleRightsChange = (nextRights) => {
    setRights(nextRights);

    if (rightsSyncTimer.current) {
      clearTimeout(rightsSyncTimer.current);
    }
    rightsSyncTimer.current = setTimeout(async () => {
      setSyncingRights(true);
      try {
        await persistRights(nextRights, { silent: true });
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not update access"));
      } finally {
        setSyncingRights(false);
      }
    }, 350);
  };

  React.useEffect(
    () => () => {
      if (rightsSyncTimer.current) clearTimeout(rightsSyncTimer.current);
    },
    []
  );

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const [{ data: rData }, { data: uData }, { data: rightsData }] = await Promise.all([
          api.get("/api/v1/admin/getPanelRoles"),
          api.get(`/api/v1/admin/getAdminUser/${id}`),
          api.get(`/api/v1/admin/getUserRights/${id}`),
        ]);
        if (cancel) return;
        setRoles(Array.isArray(rData.roles) ? rData.roles : []);
        const u = uData.user;
        if (!u) {
          toast.error("User not found");
          navigate("/settings/users");
          return;
        }
        setForm((f) => ({
          ...f,
          name: u.name ?? "",
          email: u.email ?? "",
          role: String(u.role_name ?? "staff"),
          country_code: u.country_code ?? "",
          phone: u.phone ?? "",
        }));
        const rows = Array.isArray(rightsData.rights) ? rightsData.rights : [];
        setRights(
          rows.map((r) => ({
            menu_id: r.menu_id,
            submenu_id: r.submenu_id,
            action_id: r.action_id,
          }))
        );
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load member"));
        navigate("/settings/users");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password || form.confirmPassword) {
      if (form.password !== form.confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }
      if (form.password.length < 8) {
        toast.error("Password must be at least 8 characters");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
      };
      if (form.country_code.trim()) payload.country_code = form.country_code.trim();
      else payload.country_code = null;
      if (form.phone.trim()) payload.phone = form.phone.trim();
      else payload.phone = null;

      if (form.password.trim()) {
        payload.password = form.password;
      }

      await api.put(`/api/v1/admin/updateAdminUser/${id}`, payload);
      if (rightsSyncTimer.current) {
        clearTimeout(rightsSyncTimer.current);
        rightsSyncTimer.current = null;
      }
      await persistRights(rights, { silent: true });
      toast.success("Saved changes");
      navigate("/settings/users");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not update user"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex justify-center pt-24">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hue =
    AVATAR_HUE_POOL[Math.abs(Array.from(`${form.email || form.name}`).reduce((a, c) => a + c.charCodeAt(0), 0)) % AVATAR_HUE_POOL.length];

  return (
    <div className="p-6 max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/settings/users"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        </Link>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-11 h-11 rounded-full border flex items-center justify-center font-bold shrink-0"
            style={{ backgroundColor: `${hue}22`, borderColor: `${hue}44`, color: hue }}
          >
            {(form.name || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 truncate">{form.name}</h1>
            <p className="text-sm text-zinc-500 truncate">{form.email}</p>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Profile
          </h2>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Full name</label>
            <input
              value={form.name}
              onChange={(ev) => setField("name", ev.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(ev) => setField("email", ev.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Country code</label>
              <input
                value={form.country_code}
                onChange={(ev) => setField("country_code", ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
                placeholder="+255"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Phone</label>
              <input
                value={form.phone}
                onChange={(ev) => setField("phone", ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Role
          </h2>
          <select
            value={form.role}
            onChange={(ev) => setField("role", ev.target.value)}
            className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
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

        <PermissionGate submenu="set-users" action="edit">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
              Menu &amp; action rights
              {isSelf && syncingRights ? (
                <span className="ml-2 text-xs font-normal text-zinc-500">Updating…</span>
              ) : null}
            </h2>
            {isSelf ? (
              <p className="text-xs text-zinc-500">
                Changes apply instantly to your sidebar and page access — no refresh needed.
              </p>
            ) : (
              <p className="text-xs text-zinc-500">
                Changes save automatically. The member&apos;s menu updates on their next click or within a few seconds.
              </p>
            )}
            <UserRightsEditor value={rights} onChange={handleRightsChange} />
          </div>
        </PermissionGate>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Password
          </h2>
          <p className="text-xs text-zinc-500">Leave blank to keep the existing password.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">New password</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(ev) => setField("password", ev.target.value)}
                  className="w-full px-4 py-2.5 pr-11 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {!showPwd ? <EyeIcon className="w-4 h-4" /> : <EyeSlashIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Confirm</label>
              <input
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(ev) => setField("confirmPassword", ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link
            to="/settings/users"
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
      </form>
    </div>
  );
};

export default EditUserPage;
