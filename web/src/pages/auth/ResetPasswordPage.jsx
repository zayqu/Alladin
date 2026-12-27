import React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "@/api/http.js";
import { takeReturn } from "@/utils/signInReturn.js";
import AuthShell from "@/components/shop/AuthShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import AuthFormAlert from "@/components/shop/AuthFormAlert.jsx";

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const linkLooksValid = !!token && !!email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await api.post("/api/v1/resetPassword", {
        email,
        token,
        password,
        password_confirmation: confirmPassword,
      });
      setDone(true);
      const state = takeReturn();
      setTimeout(() => navigate("/auth/login", { replace: true, state }), 2500);
    } catch (err) {
      setError(err?.response?.data?.error ?? "Could not reset the password. The link may have expired — request a new one.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle={linkLooksValid ? "Choose a new password for your account." : undefined}
      footer={
        <p className="text-center text-sm" style={{ color: "var(--text-muted)" }}>
          <Link to="/auth/login" className="font-semibold" style={{ color: "var(--brand-ink)" }}>
            Back to sign in
          </Link>
        </p>
      }
    >
      <StorePanel className="auth-panel">
        {!linkLooksValid ? (
          <AuthFormAlert message="This link is missing some information. Open the reset link from your email again, or">
            <Link to="/auth/forgot-password" className="font-semibold underline underline-offset-2">
              request a new one
            </Link>
            .
          </AuthFormAlert>
        ) : done ? (
          <AuthFormAlert type="success" message="Password updated. Taking you to sign in…" />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? <AuthFormAlert message={error} /> : null}

            <div>
              <label htmlFor="reset-new-password" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                New password
              </label>
              <input
                id="reset-new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                autoComplete="new-password"
                className="store-input w-full"
              />
            </div>

            <div>
              <label htmlFor="reset-confirm-new-password" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Confirm new password
              </label>
              <input
                id="reset-confirm-new-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="new-password"
                className="store-input w-full"
                aria-invalid={!!error}
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
              {loading ? "Saving…" : "Save new password"}
            </button>
          </form>
        )}
      </StorePanel>
    </AuthShell>
  );
};

export default ResetPasswordPage;
