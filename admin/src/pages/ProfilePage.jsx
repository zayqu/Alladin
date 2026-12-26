import React from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { useUserStore } from "@/stores/userStore.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const ProfilePage = () => {
  const user = useUserStore((s) => s.user);
  const [loading, setLoading] = React.useState(true);
  const [profile, setProfile] = React.useState(null);
  const [showCurrentPwd, setShowCurrentPwd] = React.useState(false);
  const [showNewPwd, setShowNewPwd] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await api.get("/api/v1/me");
        if (!cancelled) setProfile(data.user ?? user);
      } catch {
        if (!cancelled) setProfile(user);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.new_password !== form.new_password_confirmation) {
      toast.error("New passwords do not match.");
      return;
    }
    if (form.new_password.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put("/api/v1/admin/changeMyPassword", {
        current_password: form.current_password,
        new_password: form.new_password,
        new_password_confirmation: form.new_password_confirmation,
      });
      toast.success(data.message ?? "Password changed");
      setForm({ current_password: "", new_password: "", new_password_confirmation: "" });
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not change password"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="admin-spinner" />
      </div>
    );
  }

  const display = profile ?? user;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="admin-page-title">My profile</h1>
        <p className="admin-page-subtitle">
          View your account details and change your password.
        </p>
      </div>

      <div className="admin-card p-5 space-y-4">
        <h2 className="admin-section-title">
          Account
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-zinc-500 dark:text-zinc-400 mb-1">Name</p>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">{display?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-zinc-500 dark:text-zinc-400 mb-1">Email</p>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">{display?.email ?? "—"}</p>
          </div>
          {display?.role_label || display?.role_name ? (
            <div>
              <p className="text-zinc-500 dark:text-zinc-400 mb-1">Role</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {display.role_label ?? display.role_name}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="admin-card p-5 space-y-4"
      >
        <h2 className="admin-section-title">
          Change password
        </h2>
        <p className="text-xs text-zinc-500">Use at least 8 characters for your new password.</p>

        <div>
          <label className="admin-label">
            Current password *
          </label>
          <div className="relative">
            <input
              type={showCurrentPwd ? "text" : "password"}
              autoComplete="current-password"
              required
              value={form.current_password}
              onChange={(e) => setField("current_password", e.target.value)}
              className="admin-input w-full pr-11 pr-11"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              onClick={() => setShowCurrentPwd((v) => !v)}
              aria-label={showCurrentPwd ? "Hide password" : "Show password"}
            >
              {showCurrentPwd ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="admin-label">
              New password *
            </label>
            <div className="relative">
              <input
                type={showNewPwd ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={form.new_password}
                onChange={(e) => setField("new_password", e.target.value)}
                className="admin-input w-full pr-11 pr-11"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                onClick={() => setShowNewPwd((v) => !v)}
                aria-label={showNewPwd ? "Hide password" : "Show password"}
              >
                {showNewPwd ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="admin-label">
              Confirm new password *
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.new_password_confirmation}
              onChange={(e) => setField("new_password_confirmation", e.target.value)}
              className="admin-input w-full"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="admin-btn-primary"
          >
            {saving ? "Updating…" : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfilePage;
