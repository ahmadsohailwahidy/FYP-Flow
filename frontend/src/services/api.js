import axios from "axios";

/**
 * Shared Axios instance for all API calls.
 *
 * Features:
 *  - Base URL from VITE_API_BASE_URL environment variable
 *  - Automatically attaches JWT Bearer token from localStorage
 *  - On 401 response: clears auth data and redirects to /login
 *  - 10-second timeout for all requests
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// ── Request Interceptor ─────────────────────────────────────────────────
// Reads the JWT token from localStorage before every request and
// attaches it as an Authorization: Bearer header.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response Interceptor ────────────────────────────────────────────────
// Handles global 401 Unauthorized responses.
// Clears stored auth data and redirects to login.
// Does NOT redirect if already on the login page (avoids infinite redirect).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Always clear stale auth data
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      // Only redirect if not already on the login page
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default api;
