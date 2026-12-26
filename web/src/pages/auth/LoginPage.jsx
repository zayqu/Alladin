import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import AuthShell from "@/components/shop/AuthShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import AuthFormAlert, { AuthFormAlertRegisterLink } from "@/components/shop/AuthFormAlert.jsx";
import PhoneNumberField from "@/components/shop/PhoneNumberField.jsx";
import { getAuthErrorMessage, isAccountNotFound, isWrongPassword } from "@/utils/authError.js";
import { dialCodeFromCountryId } from "@shared/countryCodes.js";
import { AUTH } from "@shared/storefrontLabels.js";

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? "/account/orders";
  const signIn = useUserStore((s) => s.signIn);

  const [form, setForm] = React.useState({ country_id: "", phone: "", password: "" });
  const localCountry = useCurrencyStore((s) => s.country);
  const countryId = form.country_id || localCountry || "TZ";
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError("");
    setErrorHint(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setErrorHint(null);
    setLoading(true);
    try {
      const result = await signIn({
        country_code: dialCodeFromCountryId(countryId),
        phone: form.phone,
        password: form.password,
        navigate,
        redirectTo,
      });
      if (!result.ok) {
        const err = result.error;
        setError(getAuthErrorMessage(err, "Sign in failed. Please try again."));
        if (isAccountNotFound(err)) {
          setErrorHint(<AuthFormAlertRegisterLink />);
        } else if (isWrongPassword(err)) {
          setErrorHint(
            <span style={{ color: "var(--text-muted)" }}>
              <Link to="/auth/forgot-password" className="font-semibold underline underline-offset-2">
                Reset your password
              </Link>{" "}
              if you don&apos;t remember it.
            </span>
          );
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle={AUTH.loginSubtitle}
      footer={
        <p className="text-center text-sm" style={{ color: "var(--text-muted)" }}>
          Don&apos;t have an account?{" "}
          <Link to="/auth/register" state={location.state} className="font-semibold" style={{ color: "var(--brand-primary)" }}>
            Create one
          </Link>
        </p>
      }
    >
      <StorePanel className="auth-panel">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <AuthFormAlert message={error}>
              {errorHint}
            </AuthFormAlert>
          ) : null}

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Phone number
            </label>
            <PhoneNumberField
              countryId={countryId}
              onCountryIdChange={(v) => set("country_id", v)}
              phone={form.phone}
              onPhoneChange={(v) => set("phone", v)}
              invalid={!!error}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                Password
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-sm font-medium hover:underline"
                style={{ color: "var(--brand-primary)" }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="••••••••"
              required
              className="store-input w-full"
              aria-invalid={!!error}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </StorePanel>
    </AuthShell>
  );
};

export default LoginPage;
