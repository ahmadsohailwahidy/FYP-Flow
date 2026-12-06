import api from "./api";

const unwrap = (response) => response.data?.data || response.data;

const cleanParams = (params = {}) => {
  const result = {};

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      result[key] = value;
    }
  });

  return result;
};

/**
 * GET /api/users
 * Admin only — list users with filters.
 */
export const getUsers = async (params = {}) => {
  const response = await api.get("/users", {
    params: cleanParams(params),
  });

  return unwrap(response);
};

/**
 * GET /api/users/:id
 * Admin only — get one user.
 */
export const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`);
  return unwrap(response);
};

/**
 * POST /api/users
 * Admin only — create user.
 */
export const createUser = async (payload) => {
  const response = await api.post("/users", payload);
  return unwrap(response);
};

/**
 * PATCH /api/users/:id
 * Admin only — update user.
 */
export const updateUser = async (id, payload) => {
  const response = await api.patch(`/users/${id}`, payload);
  return unwrap(response);
};

/**
 * Admin only — quick status update.
 */
export const updateUserStatus = async (id, status) => {
  const response = await api.patch(`/users/${id}`, { status });
  return unwrap(response);
};

/**
 * GET /api/users/supervisors
 * Admin only — returns active supervisors for assignment dropdown.
 */
export const getActiveSupervisors = async () => {
  const response = await api.get("/users/supervisors");
  return unwrap(response);
};

/**
 * GET /api/users/evaluators
 * Admin only — returns active evaluators for evaluator assignment dropdown.
 */
export const getActiveEvaluators = async () => {
  const response = await api.get("/users/evaluators");
  return unwrap(response);
};
