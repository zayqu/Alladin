import { reactive, ref, useRouter } from "@/hooks/vueCompat";
import { useUserStore } from "@/stores/userStore";
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";

// The same account and reset email work on the shop and in the admin.
const SHOP_URL = import.meta.env.VITE_SHOP_URL || "https://alladinevents.com";

const LoginPage = () => {
  const router = useRouter();
  const signIn = useUserStore((s) => s.signIn);

  // Form state
  const form = reactive({
    email: "",
    password: "",
  });

  // UI state
  const isLoading = ref(false);
  const errorMessage = ref("");
  const showPassword = ref(false);
  const withEmail = ref(false);

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    showPassword.value = !showPassword.value;
  };

  // Email validation
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Handle login
  const handleLogin = async (event) => {
    event.preventDefault();
    errorMessage.value = "";
    if (!form.email.trim() || !form.password.trim()) {
      errorMessage.value = "Please enter both email and password";
      return;
    }

    if (!isValidEmail(form.email.trim())) {
      errorMessage.value = "Please enter a valid email address";
      return;
    }

    const email = form.email.trim().toLowerCase();
    const password = form.password.trim();

    isLoading.value = true;
    try {
      await signIn({ email, password });
      // After being signed out in the middle of work, go back to the same page.
      const returnTo = sessionStorage.getItem("alladin-admin-return-to");
      sessionStorage.removeItem("alladin-admin-return-to");
      router.push(returnTo && returnTo !== "/" ? returnTo : "/dashboard");
    } catch (err) {
      const msg =
        err?.response?.data?.error ?? err?.response?.data?.message ?? err.message ?? "Sign in failed";
      errorMessage.value = typeof msg === "string" ? msg : "Sign in failed";
    } finally {
      isLoading.value = false;
    }
  };
  return (
    <div className="mx-auto w-full max-w-sm">
      <img src="/icon01.png" alt="Alladin" className="mx-auto h-20 w-20 object-contain" />
      <h1 className="admin-page-title mt-4 text-center">Alladin Admin</h1>

      <div className="mt-8">
        {errorMessage.value ? (
          <p role="alert" className="mb-4 flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
            <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
            {errorMessage.value}
          </p>
        ) : null}

        {!withEmail.value ? (
          <button type="button" onClick={() => { withEmail.value = true; }} className="admin-btn-outline w-full">
            <EnvelopeIcon className="h-5 w-5" />
            Continue with email
          </button>
        ) : (
          <form onSubmit={(event) => void handleLogin(event)} className="space-y-4">
            <div>
              <label htmlFor="email" className="admin-label">Email</label>
              <input
                value={form.email ?? ""}
                onChange={(event) => { form.email = event.target.value; }}
                id="email"
                name="email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label htmlFor="password" className="admin-label">Password</label>
              <div className="relative">
                <input
                  value={form.password ?? ""}
                  onChange={(event) => { form.password = event.target.value; }}
                  id="password"
                  name="password"
                  type={showPassword.value ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className="admin-input w-full pr-12"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword.value ? "Hide password" : "Show password"}
                  className="admin-icon-btn absolute right-0.5 top-0.5"
                >
                  {showPassword.value ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading.value} className="admin-btn-primary w-full">
              {isLoading.value ? "Signing in…" : "Sign in"}
            </button>
            <p className="text-center">
              <a href={`${SHOP_URL}/auth/forgot-password`} className="admin-link">Forgot your password?</a>
            </p>
          </form>
        )}
      </div>

      <p className="mt-10 text-center text-sm text-zinc-500">
        <a href={`${SHOP_URL}/privacy-policy`} className="hover:underline">Privacy policy</a>
      </p>
    </div>
  );
};

export default LoginPage;
