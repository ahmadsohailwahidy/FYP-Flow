import api from "./api";

/**
 * Authentication service.
 * Wraps all auth-related API calls.
 *
 * Note on response structure:
 * The backend wraps all responses in { success, message, data }.
 * These functions unwrap and return only the inner `data` object.
 */

/**
 * POST /api/auth/login
 * Authenticate with email and password.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, user: object }>}
 */
export const login = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  // response.data = { success, message, data: { token, user } }
  return response.data.data;
};

/**
 * GET /api/auth/me
 * Fetch the currently authenticated user's profile.
 * JWT token is automatically attached by the Axios request interceptor.
 *
 * @returns {Promise<object>} Safe user object (no passwordHash)
 */
export const getMe = async () => {
  const response = await api.get("/auth/me");
  // response.data = { success, message, data: { id, fullName, email, role, ... } }
  return response.data.data;
};
