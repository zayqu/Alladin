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

const AVATAR_HUE_POOL = ["#c9973a", "#6f8fb5", "#5c9a77", "#9179a8", "#6b7280"];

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
      <div className="flex justify-center pt-24">
        <div className="admin-spinner" />
      </div>
    );
  }

  const hue =
    AVATAR_HUE_POOL[Math.abs(Array.from(`${form.email || form.name}`).reduce((a, c) => a + c.charCodeAt(0), 0)) % AVATAR_HUE_POOL.length];

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/settings/users"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-11 h-11 rounded-full border flex items-center justify-center font-bold shrink-0"
            style={{ backgroundColor: `${hue}22`, borderColor: `${hue}44`, color: hue }}
          >
            {(form.name || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="admin-page-title">{form.name}</h1>
            <p className="admin-page-subtitle">{form.email}</p>
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Profile
          </h2>
          <div>
            <label className="admin-label">Full name</label>
            <input
              value={form.name}
              onChange={(ev) => setField("name", ev.target.value)}
              className="admin-input w-full"
            />
          </div>
          <div>
            <label className="admin-label">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(ev) => setField("email", ev.target.value)}
              className="admin-input w-full"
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
              />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Role
          </h2>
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

        <PermissionGate submenu="set-users" action="edit">
          <div className="admin-card p-5 space-y-4">
            <h2 className="admin-section-title">
              Menu &amp; action rights
              {isSelf && syncingRights ? (
                <span className="ml-2 text-xs font-normal text-zinc-500">Updating…</span>
              ) : null}
            </h2>
            {isSelf ? (
              <p className="text-xs text-zinc-500">
                Changes take effect right away.
              </p>
            ) : (
              <p className="text-xs text-zinc-500">
                Changes save automatically. The member&apos;s menu updates on their next click or within a few seconds.
              </p>
            )}
            <UserRightsEditor value={rights} onChange={handleRightsChange} />
          </div>
        </PermissionGate>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Password
          </h2>
          <p className="text-xs text-zinc-500">Leave blank to keep the existing password.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">New password</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(ev) => setField("password", ev.target.value)}
                  className="admin-input w-full pr-11 pr-11"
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
              <label className="admin-label">Confirm</label>
              <input
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(ev) => setField("confirmPassword", ev.target.value)}
                className="admin-input w-full"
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
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditUserPage;
