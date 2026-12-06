import api from "./api";

/**
 * GET /api/rubrics
 * Admin — list all rubrics with criteria count and evaluations count.
 */
export const getRubrics = async () => {
  const response = await api.get("/rubrics");
  return response.data.data;
};

/**
 * POST /api/rubrics
 * Admin — create a new rubric.
 * @param {{ name: string, description?: string }} data
 */
export const createRubric = async (data) => {
  const response = await api.post("/rubrics", data);
  return response.data.data;
};

/**
 * GET /api/rubrics/active
 * Admin, evaluator — get the currently active rubric with all criteria.
 * Returns null if no rubric is active.
 */
export const getActiveRubric = async () => {
  const response = await api.get("/rubrics/active");
  return response.data.data;
};

/**
 * GET /api/rubrics/:id
 * Admin — get a specific rubric with all its criteria.
 * @param {number} id
 */
export const getRubricById = async (id) => {
  const response = await api.get(`/rubrics/${id}`);
  return response.data.data;
};

/**
 * POST /api/rubrics/:id/criteria
 * Admin — add a criterion to a rubric.
 * @param {number} rubricId
 * @param {{ criterion_name, description?, max_score, weight?, order_index }} data
 */
export const addRubricCriterion = async (rubricId, data) => {
  const response = await api.post(`/rubrics/${rubricId}/criteria`, data);
  return response.data.data;
};

/**
 * PATCH /api/rubrics/:id/activate
 * Admin — activate this rubric (deactivates all others atomically).
 * @param {number} rubricId
 */
export const activateRubric = async (rubricId) => {
  const response = await api.patch(`/rubrics/${rubricId}/activate`);
  return response.data.data;
};
