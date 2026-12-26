import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import AuthShell from "@/components/shop/AuthShell.jsx";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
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
  const storeName = useStoreThemeStore((s) => s.brand.store_name) || "Alladin";

  const [form, setForm] = React.useState({ email: "", country_id: "", phone: "", password: "" });
  const localCountry = useCurrencyStore((s) => s.country);
  const countryId = form.country_id || localCountry || "TZ";
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);
  const [open, setOpen] = React.useState(false);
  const [byPhone, setByPhone] = React.useState(false);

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
        ...(byPhone ? { country_code: dialCodeFromCountryId(countryId), phone: form.phone } : { email: form.email }),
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

  if (!open) {
    return (
      <AuthShell title={`Sign in to ${storeName}`} subtitle={AUTH.loginSubtitle}>
        <div className="space-y-3">
          <button type="button" onClick={() => setOpen(true)} className="btn-outline w-full" style={{ background: "var(--bg-field)" }}>Continue with email</button>
          <Link to="/auth/register" state={location.state} className="btn-outline w-full" style={{ background: "var(--bg-field)" }}>Create an account</Link>
          <Link to="/" className="flex min-h-12 items-center justify-center font-semibold">Continue browsing</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={`Sign in to ${storeName}`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <AuthFormAlert message={error}>
              {errorHint}
            </AuthFormAlert>
          ) : null}

          {byPhone ? <div>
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
          </div> : <div>
            <label htmlFor="sign-in-email" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Email
            </label>
            <input
              id="sign-in-email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className="store-input w-full"
              aria-invalid={!!error}
            />
          </div>}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                Password
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-sm font-medium hover:underline"
                style={{ color: "var(--brand-ink)" }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              autoComplete="current-password"
              aria-label="Password"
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
      <button type="button" onClick={() => { setByPhone(!byPhone); setError(""); setErrorHint(null); }} className="mt-3 flex min-h-12 w-full items-center justify-center font-semibold">{byPhone ? "Use email instead" : "Use phone number instead"}</button>
      <button type="button" onClick={() => setOpen(false)} className="flex min-h-12 w-full items-center justify-center font-semibold">Back</button>
    </AuthShell>
  );
};

export default LoginPage;
