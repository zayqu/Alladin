import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { readBuyNow } from "@/utils/buyNow.js";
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
  // On the way to checkout, say so and show that nothing chosen is lost.
  const checkingOut = redirectTo.startsWith("/checkout");
  const cartItems = useCartStore((s) => s.items);
  const buyNow = redirectTo.includes("buy=now") ? readBuyNow() : null;
  const pieces = (buyNow?.items ?? cartItems).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const storeName = useStoreThemeStore((s) => s.brand.store_name) || "Alladin";

  const [form, setForm] = React.useState({ email: "", country_id: "", phone: "", password: "" });
  const localCountry = useCurrencyStore((s) => s.country);
  const countryId = form.country_id || localCountry || "TZ";
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);
  const [open, setOpen] = React.useState(false);
  const [byPhone, setByPhone] = React.useState(false);
  const title = checkingOut ? AUTH.checkoutTitle : `Sign in to ${storeName}`;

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
              <Link to="/auth/forgot-password" state={location.state} className="font-semibold underline underline-offset-2">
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
      <AuthShell title={title} subtitle={checkingOut ? AUTH.checkoutSubtitle(pieces) : AUTH.loginSubtitle}>
        <div className="space-y-3">
          {[[AUTH.byEmail, false], [AUTH.byPhone, true]].map(([label, phone]) => (
            <button key={label} type="button" onClick={() => { setByPhone(phone); setOpen(true); }} className="btn-outline w-full" style={{ background: "var(--bg-field)" }}>{label}</button>
          ))}
          <Link to="/auth/register" state={location.state} className="btn-outline w-full" style={{ background: "var(--bg-field)" }}>Create an account</Link>
          <Link to={checkingOut ? (buyNow?.from ?? "/cart") : "/"} className="btn-soft w-full">{checkingOut ? (buyNow ? "Back to the product" : "Back to cart") : "Continue browsing"}</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={title}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <AuthFormAlert message={error}>
              {errorHint}
            </AuthFormAlert>
          ) : null}

          {byPhone ? <div>
            <label htmlFor="sign-in-phone-number" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Phone number
            </label>
            <PhoneNumberField
              id="sign-in-phone-number"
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
              <label htmlFor="sign-in-password" className="block text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                Password
              </label>
              <Link
                to="/auth/forgot-password"
                state={location.state}
                className="text-sm font-medium hover:underline"
                style={{ color: "var(--brand-ink)" }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="sign-in-password"
              type="password"
              autoComplete="current-password"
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
      <button type="button" onClick={() => { setByPhone(!byPhone); setError(""); setErrorHint(null); }} className="btn-outline mt-3 w-full">{byPhone ? "Use email instead" : "Use phone number instead"}</button>
      <button type="button" onClick={() => setOpen(false)} className="btn-soft mt-3 w-full">Back</button>
    </AuthShell>
  );
};

export default LoginPage;
