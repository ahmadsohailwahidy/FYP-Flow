import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, GraduationCap } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirect } from "../../utils/roleRedirect";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import LoadingScreen from "../../components/common/LoadingScreen";

/**
 * LoginPage — public authentication entry point.
 *
 * Features:
 *  - Client-side validation (email format, password length)
 *  - Password visibility toggle
 *  - Displays backend error messages (wrong password, inactive account, etc.)
 *  - Loading state during the login request
 *  - Auto-redirects authenticated users to their role dashboard
 */
const LoginPage = () => {
  const { loginUser, isAuthenticated, loading, error, clearError, user } =
    useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" });

  // While the AuthContext is restoring a previous session, show the loader
  // so the user doesn't see the login form flash before being redirected.
  if (loading) {
    return <LoadingScreen />;
  }

  // Already authenticated — send straight to the appropriate dashboard
  if (isAuthenticated && user) {
    return <Navigate to={getRoleRedirect(user.role)} replace />;
  }

  // ── Field change handlers ─────────────────────────────────────────────
  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (error) clearError();
    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (error) clearError();
    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
  };

  // ── Client-side validation ────────────────────────────────────────────
  const validate = () => {
    const errors = { email: "", password: "" };
    let valid = true;

    if (!email.trim()) {
      errors.email = "Email address is required.";
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
      valid = false;
    }

    if (!password) {
      errors.password = "Password is required.";
      valid = false;
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
      valid = false;
    }

    setFieldErrors(errors);
    return valid;
  };

  // ── Form submission ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    // loginUser handles navigation on success and sets error on failure
    await loginUser(email.trim(), password);
    setIsSubmitting(false);
  };

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* ── Login card ─────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* Card header / brand banner */}
          <div className="bg-gradient-to-r from-indigo-700 to-indigo-500 px-8 py-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-2xl mb-4">
              <GraduationCap
                size={34}
                className="text-white"
                aria-hidden="true"
              />
            </div>
            <h1 className="text-xl font-bold text-white mb-1">
              FYP Management System
            </h1>
            <p className="text-indigo-200 text-sm">
              Final Year Project Management &amp; Evaluation
            </p>
          </div>

          {/* Form area */}
          <div className="px-8 py-7">
            <h2 className="text-lg font-bold text-slate-800 mb-0.5">Sign in</h2>
            <p className="text-sm text-slate-500 mb-6">
              Enter your credentials to continue
            </p>

            {/* Backend / API error */}
            {error && (
              <div className="mb-5">
                <Alert variant="error" message={error} onDismiss={clearError} />
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="space-y-4">
                {/* Email */}
                <Input
                  label="Email Address"
                  type="email"
                  id="email"
                  value={email}
                  onChange={handleEmailChange}
                  placeholder="you@example.com"
                  leftIcon={Mail}
                  error={fieldErrors.email}
                  autoComplete="email"
                  autoFocus
                  disabled={isSubmitting}
                />

                {/* Password */}
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={handlePasswordChange}
                  placeholder="••••••••"
                  leftIcon={Lock}
                  error={fieldErrors.password}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      className="text-slate-400 hover:text-slate-600 transition-colors p-0.5"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                    </button>
                  }
                />

                {/* Submit */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    loading={isSubmitting}
                  >
                    {isSubmitting ? "Signing in…" : "Sign In"}
                  </Button>
                </div>
              </div>
            </form>
          </div>

          {/* Card footer */}
          <div className="px-8 pb-6 -mt-1 text-center">
            <p className="text-xs text-slate-400 leading-relaxed">
              Access is restricted to registered system users.
              <br />
              Contact your administrator if you need an account.
            </p>
          </div>
        </div>

        {/* Below-card note */}
        <p className="text-center text-xs text-slate-400 mt-5">
          &copy; {new Date().getFullYear()} FYP Management System
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
