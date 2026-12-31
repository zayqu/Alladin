import React from "react";
import { translate } from "@shared/i18n/translate.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link } from "react-router-dom";
import AccountShell from "@/components/shop/AccountShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import api from "@/api/http.js";
import { useUserStore } from "@/stores/userStore.js";
import toast from "react-hot-toast";
import AccountAppearanceSection from "@/components/shop/AccountAppearanceSection.jsx";

const ProfilePage = () => {
  usePageHead("Profile", { noindex: true });
  const user = useUserStore((s) => s.user);

  const [form, setForm] = React.useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    country_code: user?.country_code ?? "",
    phone: user?.phone ?? "",
  });

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await api.get("/api/v1/me");
        if (!cancelled && data.user) {
          useUserStore.setState({ user: data.user });
        }
      } catch {
        // keep cached session user
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    setForm({
      name: user?.name ?? "",
      email: user?.email ?? "",
      country_code: user?.country_code ?? "",
      phone: user?.phone ?? "",
    });
  }, [user?.name, user?.email, user?.country_code, user?.phone]);

  const [pwd, setPwd] = React.useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [saving, setSaving] = React.useState(false);
  const [pwdLoading, setPwdLoading] = React.useState(false);
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await api.get("/api/v1/me");
        if (!cancelled && data.user) {
          useUserStore.setState({ user: data.user });
        }
      } catch {
        // keep cached session user
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/api/v1/customer/updateProfile", {
        name: form.name,
        email: form.email.trim(),
        country_code: form.country_code,
        phone: form.phone,
      });
      if (data.user) {
        useUserStore.setState({ user: data.user });
      }
      toast.success(data.message ?? "Profile updated");
    } catch (err) {
      toast.error(err?.response?.data?.error ?? "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setPwdLoading(true);
    try {
      await api.put("/api/v1/customer/changePassword", {
        current_password: pwd.current_password,
        new_password: pwd.new_password,
        new_password_confirmation: pwd.new_password_confirmation,
      });
      setPwd({ current_password: "", new_password: "", new_password_confirmation: "" });
      toast.success("Password changed");
    } catch (err) {
      toast.error(err?.response?.data?.error ?? "Could not change password");
    } finally {
      setPwdLoading(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!window.confirm(translate("Permanently delete your account? This cannot be undone. You will be signed out."))) {
      return;
    }
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/customer/deleteAccount", { password: deletePassword });
      await useUserStore.getState().signOut();
      toast.success(data.message ?? "Your account has been permanently deleted.");
      window.location.assign("/");
    } catch (err) {
      toast.error(err?.response?.data?.error ?? "Could not delete account");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AccountShell title="Profile">
      <div className="grid lg:grid-cols-2 gap-6">
        <StorePanel title="Profile details">
          <form onSubmit={handleProfile} className="space-y-4">
            <div>
              <label htmlFor="profile-full-name" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Full name *
              </label>
              <input
                id="profile-full-name"
                autoComplete="name"
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="store-input w-full"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Email *
              </label>
              <input
                id="profile-email"
                required
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                className="store-input w-full"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-country-code" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Country code *
                </label>
                <input
                  id="profile-country-code"
                  autoComplete="tel-country-code"
                  required
                  value={form.country_code}
                  onChange={(e) => set("country_code", e.target.value)}
                  placeholder="+"
                  className="store-input w-full"
                />
              </div>
              <div>
                <label htmlFor="profile-phone" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                  Phone *
                </label>
                <input
                  id="profile-phone"
                  autoComplete="tel-national"
                  required
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  type="tel"
                  className="store-input w-full"
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
              {saving ? "Saving…" : "Save profile"}
            </button>
          </form>
        </StorePanel>

        <StorePanel title="Change password">
          <form onSubmit={handlePassword} className="space-y-4">
            <div>
              <label htmlFor="profile-current-password" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Current password *
              </label>
              <input
                id="profile-current-password"
                autoComplete="current-password"
                required
                type="password"
                value={pwd.current_password}
                onChange={(e) => setPwd((p) => ({ ...p, current_password: e.target.value }))}
                className="store-input w-full"
              />
            </div>

            <div>
              <label htmlFor="profile-new-password" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                New password *
              </label>
              <input
                id="profile-new-password"
                autoComplete="new-password"
                required
                type="password"
                minLength={6}
                value={pwd.new_password}
                onChange={(e) => setPwd((p) => ({ ...p, new_password: e.target.value }))}
                className="store-input w-full"
              />
            </div>

            <div>
              <label htmlFor="profile-confirm-new-password" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
                Confirm new password *
              </label>
              <input
                id="profile-confirm-new-password"
                autoComplete="new-password"
                required
                type="password"
                minLength={6}
                value={pwd.new_password_confirmation}
                onChange={(e) => setPwd((p) => ({ ...p, new_password_confirmation: e.target.value }))}
                className="store-input w-full"
              />
            </div>

            <button type="submit" disabled={pwdLoading} className="btn-outline disabled:opacity-60">
              {pwdLoading ? "Updating…" : "Update password"}
            </button>
          </form>
        </StorePanel>
      </div>

      <StorePanel title="Delete account" className="mt-6">
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Permanently delete your account and personal profile. This is not a temporary deactivation. Orders already placed stay with the store so they can be fulfilled.
          </p>
          <div>
            <label htmlFor="profile-password" className="text-sm font-medium mb-1.5 block" style={{ color: "var(--text-secondary)" }}>
              Password *
            </label>
            <input
              id="profile-password"
              required
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="store-input w-full"
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={deleting} className="btn-outline is-danger disabled:opacity-50">
            {deleting ? "Deleting…" : "Delete account"}
          </button>
        </form>
      </StorePanel>

      <AccountAppearanceSection className="mt-8" />

      <Link to="/" className="text-xs font-medium mt-8 inline-block" style={{ color: "var(--brand-ink)" }}>
        Back to storefront
      </Link>
    </AccountShell>
  );
};

export default ProfilePage;
