import React from "react";
import { Link, useLocation } from "react-router-dom";
import { keepReturn } from "@/utils/signInReturn.js";
import api from "@/api/http.js";
import AuthShell from "@/components/shop/AuthShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import AuthFormAlert from "@/components/shop/AuthFormAlert.jsx";

const ForgotPasswordPage = () => {
  const { state } = useLocation();
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // The server always answers the same way here, whether or not the email has an
      // account, so there is nothing to branch on — just show the message it sent back.
      await api.post("/api/v1/forgotPassword", { email: email.trim() });
      keepReturn(state?.from);
      setSent(true);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter the email on your account and we'll send you a link to set a new password."
      footer={
        <p className="text-center text-sm" style={{ color: "var(--text-muted)" }}>
          Remembered it?{" "}
          <Link to="/auth/login" state={state} className="font-semibold" style={{ color: "var(--brand-ink)" }}>
            Sign in
          </Link>
        </p>
      }
    >
      <StorePanel className="auth-panel">
        {sent ? (
          <AuthFormAlert
            type="success"
            message="If that email has an account, a reset link is on its way. Check your inbox (and spam folder) for an email from Alladin."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? <AuthFormAlert message={error} /> : null}

            <div>
              <label htmlFor="recover-email" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Email
              </label>
              <input
                id="recover-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="store-input w-full"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
      </StorePanel>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
