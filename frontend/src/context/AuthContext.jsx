import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import { login as apiLogin, getMe } from "../services/auth.service";
import { getRoleRedirect } from "../utils/roleRedirect";

/**
 * AuthContext — global authentication state for the application.
 *
 * Provided values:
 *   user             — current user object or null
 *   token            — JWT string or null
 *   isAuthenticated  — boolean shorthand for !!user
 *   loading          — true only during the initial session restoration check
 *   error            — last authentication error message or null
 *   loginUser()      — attempt login; navigates on success, sets error on failure
 *   logoutUser()     — clears auth and navigates to /login
 *   refreshCurrentUser() — re-fetches user data from the API
 *   clearError()     — resets the error state to null
 */
const AuthContext = createContext(null);

/**
 * Custom hook to consume the auth context.
 * Must be called inside a component wrapped by AuthProvider.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return context;
};

/**
 * AuthProvider — wraps the app and provides auth state + actions.
 *
 * Session restoration on mount:
 *   1. Reads token from localStorage
 *   2. If found, calls GET /api/auth/me to validate the token
 *   3. If valid: restores the user session silently
 *   4. If invalid/expired: clears localStorage and remains logged out
 *
 * Must be rendered inside <BrowserRouter> so useNavigate works.
 */
export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); // True only during initial check
  const [error, setError] = useState(null);

  // ── Session Restoration ─────────────────────────────────────────────
  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem("token");

      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        // Validate the stored token by fetching the current user
        const userData = await getMe();
        setUser(userData);
        setToken(storedToken);
      } catch (err) {
        // Token is invalid, expired, or the user no longer exists
        console.warn("Session could not be restored:", err.message);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []); // Runs once on mount

  // ── loginUser ───────────────────────────────────────────────────────
  /**
   * Attempt to log in with email and password.
   * On success: stores credentials, sets state, and navigates to role dashboard.
   * On failure: sets the error message so the LoginPage can display it.
   *
   * @param {string} email
   * @param {string} password
   * @returns {Promise<boolean>} true on success, false on failure
   */
  const loginUser = useCallback(
    async (email, password) => {
      setError(null);

      try {
        const { token: newToken, user: userData } = await apiLogin(
          email,
          password,
        );

        // Persist to localStorage for session restoration on next page load
        localStorage.setItem("token", newToken);
        localStorage.setItem("user", JSON.stringify(userData));

        // Update state
        setToken(newToken);
        setUser(userData);

        // Navigate to the dashboard appropriate for this user's role
        navigate(getRoleRedirect(userData.role), { replace: true });

        return true;
      } catch (err) {
        // Use backend error message if available, otherwise generic fallback
        const message =
          err.response?.data?.message ||
          "Login failed. Please check your credentials.";
        setError(message);
        return false;
      }
    },
    [navigate],
  );

  // ── logoutUser ──────────────────────────────────────────────────────
  /**
   * Clear all auth state and redirect to the login page.
   */
  const logoutUser = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setToken(null);
    setError(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  // ── refreshCurrentUser ──────────────────────────────────────────────
  /**
   * Re-fetch the current user's profile from the API.
   * Useful after profile updates (Phase 5+).
   */
  const refreshCurrentUser = useCallback(async () => {
    try {
      const userData = await getMe();
      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));
    } catch (err) {
      console.error("Failed to refresh user data:", err.message);
    }
  }, []);

  // ── clearError ──────────────────────────────────────────────────────
  const clearError = useCallback(() => setError(null), []);

  const contextValue = {
    user,
    token,
    isAuthenticated: !!user,
    loading,
    error,
    loginUser,
    logoutUser,
    refreshCurrentUser,
    clearError,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export default AuthContext;
