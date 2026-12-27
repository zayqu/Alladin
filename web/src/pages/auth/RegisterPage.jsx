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
  /** The field the message is about, so it can be marked and focused. */
  const [wrongField, setWrongField] = React.useState("");
  const refuse = (message, field) => {
    setError(message);
    setErrorHint(null);
    setWrongField(field);
    document.getElementById(field)?.focus();
  };
  const wrong = (field) => (wrongField === field ? { "aria-invalid": true, "aria-describedby": "form-problem" } : {});
  const [policyAccepted, setPolicyAccepted] = React.useState(false);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const policyPublished = Number(policy?.version ?? 0) > 0;

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setWrongField("");
    setError("");
    setErrorHint(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      refuse("Passwords do not match.", "register-confirm-password");
      return;
    }
    if (form.password.length < 6) {
      refuse("Password must be at least 6 characters.", "register-password");
      return;
    }
    if (!form.email.trim()) {
      refuse("Email is required.", "register-email");
      return;
    }
    if (policyPublished && !policyAccepted) {
      refuse(PRIVACY.registerRequired, "register-policy");
      return;
    }
    setError("");
    setErrorHint(null);
    setWrongField("");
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
          setWrongField("register-phone-number");
          setErrorHint(
            <span>
              You already have an account with this number. <AuthFormAlertLoginLink /> and use your
              existing password.
            </span>
          );
        } else if (String(err?.response?.data?.error ?? "").toLowerCase().includes("email")) {
          setWrongField("register-email");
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
          <Link to="/auth/login" state={location.state} className="font-semibold" style={{ color: "var(--brand-ink)" }}>
            Sign in
          </Link>
        </p>
      }
    >
      <StorePanel className="auth-panel">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <AuthFormAlert id="form-problem" message={error}>
              {errorHint}
            </AuthFormAlert>
          ) : null}

          <div>
            <label htmlFor="register-full-name" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Full name
            </label>
            <input
              id="register-full-name"
              autoComplete="name"
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Your name"
              required
              className="store-input w-full"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Email
            </label>
            <input
              id="register-email"
              {...wrong("register-email")}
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
            <label htmlFor="register-phone-number" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Phone number
            </label>
            <PhoneNumberField
              id="register-phone-number"
              countryId={countryId}
              onCountryIdChange={(v) => set("country_id", v)}
              phone={form.phone}
              onPhoneChange={(v) => set("phone", v)}
              invalid={wrongField === "register-phone-number"}
            />
          </div>

          <div>
            <label htmlFor="register-password" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Password
            </label>
            <input
              id="register-password"
              autoComplete="new-password"
              {...wrong("register-password")}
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
            <label htmlFor="register-confirm-password" className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Confirm password
            </label>
            <input
              id="register-confirm-password"
              autoComplete="new-password"
              {...wrong("register-confirm-password")}
              type="password"
              value={form.confirm_password}
              onChange={(e) => set("confirm_password", e.target.value)}
              placeholder="••••••••"
              required
              className="store-input w-full"
            />
          </div>

          {policyPublished && (
            <label className="flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: "var(--text-secondary)" }}>
              <input
                id="register-policy"
                type="checkbox"
                {...wrong("register-policy")}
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
                  style={{ color: "var(--brand-ink)" }}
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
