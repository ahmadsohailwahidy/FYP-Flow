import api from "./api";

/**
 * GET /api/users/evaluators
 * Admin — list all active users with role "evaluator".
 * Used to populate the evaluator selection dropdown.
 */
export const getActiveEvaluators = async () => {
  const response = await api.get("/users/evaluators");
  return response.data.data;
};

/**
 * POST /api/projects/:projectId/evaluations
 * Admin — assign an evaluator to a project using the active rubric.
 * @param {number} projectId
 * @param {{ evaluator_id: number }} data
 */
export const assignEvaluator = async (projectId, data) => {
  const response = await api.post(`/projects/${projectId}/evaluations`, data);
  return response.data.data;
};

/**
 * GET /api/projects/:projectId/evaluations
 * Admin — get all evaluations for a specific project.
 * @param {number} projectId
 */
export const getProjectEvaluations = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/evaluations`);
  return response.data.data;
};

/**
 * GET /api/evaluations
 * Evaluator: returns only their own assigned evaluations.
 * Admin: returns all evaluations in the system.
 */
export const getEvaluations = async () => {
  const response = await api.get("/evaluations");
  return response.data.data;
};

/**
 * GET /api/evaluations/:id
 * Evaluator (own only) / Admin — get full evaluation detail.
 * Includes project, rubric with criteria, and existing scores.
 * @param {number|string} id
 */
export const getEvaluationById = async (id) => {
  const response = await api.get(`/evaluations/${id}`);
  return response.data.data;
};

/**
 * PUT /api/evaluations/:id/scores
 * Evaluator — save/update scores (draft mode, repeatable before submission).
 * @param {number|string} evaluationId
 * @param {{ scores: Array<{ rubric_criterion_id, score, comments? }>, remarks?: string }} data
 */
export const saveEvaluationScores = async (evaluationId, data) => {
  const response = await api.put(`/evaluations/${evaluationId}/scores`, data);
  return response.data.data;
};

/**
 * POST /api/evaluations/:id/submit
 * Evaluator — submit the final evaluation (locks scores, calculates totalScore).
 * @param {number|string} evaluationId
 */
export const submitEvaluation = async (evaluationId) => {
  const response = await api.post(`/evaluations/${evaluationId}/submit`);
  return response.data.data;
};
