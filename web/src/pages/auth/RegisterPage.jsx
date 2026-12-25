import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import AuthShell from "@/components/shop/AuthShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import AuthFormAlert, { AuthFormAlertLoginLink } from "@/components/shop/AuthFormAlert.jsx";
import PhoneNumberField from "@/components/shop/PhoneNumberField.jsx";
import { getAuthErrorMessage, isPhoneAlreadyRegistered } from "@/utils/authError.js";
import { dialCodeFromCountryId } from "@shared/countryCodes.js";
import { AUTH, PRIVACY } from "@shared/storefrontLabels.js";
import { usePrivacyPolicyStore } from "@/stores/privacyPolicyStore.js";

const RegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? undefined;
  const signUp = useUserStore((s) => s.signUp);

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    country_id: "",
    phone: "",
    password: "",
    confirm_password: "",
  });
  const localCountry = useCurrencyStore((s) => s.country);
  const countryId = form.country_id || localCountry || "TZ";
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [errorHint, setErrorHint] = React.useState(null);
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const policyPublished = Number(policy?.version ?? 0) > 0;

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError("");
    setErrorHint(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      setErrorHint(null);
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      setErrorHint(null);
      return;
    }
    if (!form.email.trim()) {
      setError("Email is required.");
      setErrorHint(null);
      return;
    }
    if (policyPublished && !policyAccepted) {
      setError(PRIVACY.registerRequired);
      setErrorHint(null);
      return;
    }
    setError("");
    setErrorHint(null);
    setLoading(true);
    try {
      const result = await signUp({
        name: form.name,
        email: form.email.trim(),
        country_code: dialCodeFromCountryId(countryId),
        phone: form.phone,
        password: form.password,
        privacy_policy_accepted: policyAccepted,
        navigate,
        redirectTo,
      });
      if (!result.ok) {
        const err = result.error;
        setError(getAuthErrorMessage(err, "Could not create your account. Please try again."));
        if (isPhoneAlreadyRegistered(err)) {
          setErrorHint(
            <span>
              You already have an account with this number. <AuthFormAlertLoginLink /> and use your
              existing password.
            </span>
          );
        } else if (String(err?.response?.data?.error ?? "").toLowerCase().includes("email")) {
          setErrorHint(
            <span>
              <AuthFormAlertLoginLink /> if this email is already yours.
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
      title="Create account"
      subtitle={AUTH.registerSubtitle}
      footer={
        <p className="text-center text-sm" style={{ color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <Link to="/auth/login" state={location.state} className="font-semibold" style={{ color: "var(--brand-primary)" }}>
            Sign in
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
              Full name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Your name"
              required
              className="store-input w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              className="store-input w-full"
            />
          </div>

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
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="store-input w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Confirm password
            </label>
            <input
              type="password"
              value={form.confirm_password}
              onChange={(e) => set("confirm_password", e.target.value)}
              placeholder="••••••••"
              required
              className="store-input w-full"
              aria-invalid={!!error}
            />
          </div>

          {policyPublished && (
            <label className="flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: "var(--text-secondary)" }}>
              <input
                type="checkbox"
                checked={policyAccepted}
                onChange={(e) => {
                  setPolicyAccepted(e.target.checked);
                  setError("");
                  setErrorHint(null);
                }}
                className="mt-0.5 w-4 h-4 shrink-0 accent-(--brand-primary)"
                required
              />
              <span>
                {PRIVACY.registerCheckbox}{" "}
                <Link
                  to="/privacy-policy"
                  target="_blank"
                  rel="noopener"
                  className="font-semibold underline underline-offset-2"
                  style={{ color: "var(--brand-primary)" }}
                >
                  {PRIVACY.policyLinkLabel}
                </Link>
                .
              </span>
            </label>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
      </StorePanel>
    </AuthShell>
  );
};

export default RegisterPage;
