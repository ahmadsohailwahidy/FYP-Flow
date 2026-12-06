import api from "./api";

/**
 * GET /api/presentations
 * Admin — list ALL schedules (draft, published, cancelled).
 */
export const getPresentations = async () => {
  const response = await api.get("/presentations");
  return response.data.data;
};

/**
 * POST /api/presentations
 * Admin — create a new schedule (saved as draft).
 * @param {{ project_id, scheduled_date, time_slot, venue, panel_info? }} data
 */
export const createPresentation = async (data) => {
  const response = await api.post("/presentations", data);
  return response.data.data;
};

/**
 * GET /api/presentations/:id
 * Authenticated — admin sees any status, others see published only.
 * @param {number|string} id - Schedule ID
 */
export const getPresentationById = async (id) => {
  const response = await api.get(`/presentations/${id}`);
  return response.data.data;
};

/**
 * PUT /api/presentations/:id
 * Admin — update a draft schedule.
 * @param {number|string} id
 * @param {{ scheduled_date?, time_slot?, venue?, panel_info? }} data
 */
export const updatePresentation = async (id, data) => {
  const response = await api.put(`/presentations/${id}`, data);
  return response.data.data;
};

/**
 * PATCH /api/presentations/:id/publish
 * Admin — publish a draft schedule (makes it visible to all users).
 * @param {number|string} id
 */
export const publishPresentation = async (id) => {
  const response = await api.patch(`/presentations/${id}/publish`);
  return response.data.data;
};

/**
 * PATCH /api/presentations/:id/cancel
 * Admin — cancel a schedule (soft delete, record is retained).
 * @param {number|string} id
 */
export const cancelPresentation = async (id) => {
  const response = await api.patch(`/presentations/${id}/cancel`);
  return response.data.data;
};

/**
 * GET /api/projects/:projectId/presentation
 * Authenticated — get the schedule for a specific project.
 * Access rules enforced by the backend based on role.
 * @param {number|string} projectId
 */
export const getProjectPresentation = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/presentation`);
  return response.data.data;
};

/**
 * GET /api/presentations/my-schedule
 * Student / Supervisor — view published schedules for own/assigned projects.
 */
export const getMyPresentationSchedule = async () => {
  const response = await api.get("/presentations/my-schedule");
  return response.data.data;
};

/**
 * GET /api/presentations/published
 * All authenticated users — view all published schedules.
 * Primarily for evaluators.
 */
export const getPublishedPresentations = async () => {
  const response = await api.get("/presentations/published");
  return response.data.data;
};
