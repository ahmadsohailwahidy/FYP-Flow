import api from "./api";

/**
 * GET /api/milestone-templates
 * Returns all milestone templates ordered by index.
 */
export const getMilestoneTemplates = async () => {
  const response = await api.get("/milestone-templates");
  return response.data.data;
};

/**
 * POST /api/milestone-templates
 * Admin creates a new template.
 * @param {object} data - { name, description, order_index, due_date, open_date }
 */
export const createMilestoneTemplate = async (data) => {
  const response = await api.post("/milestone-templates", data);
  return response.data.data;
};

/**
 * PUT /api/milestone-templates/:id
 * Admin updates an existing template.
 * @param {number} id
 * @param {object} data - editable fields
 */
export const updateMilestoneTemplate = async (id, data) => {
  const response = await api.put(`/milestone-templates/${id}`, data);
  return response.data.data;
};

/**
 * GET /api/projects/:projectId/milestones
 * Returns all milestone templates with submission status for one project.
 */
export const getProjectMilestones = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/milestones`);
  return response.data.data;
};

/**
 * POST /api/projects/:projectId/milestones/:templateId/submit
 * Student submits or resubmits a milestone.
 * @param {number} projectId
 * @param {number} templateId
 * @param {FormData} formData - contains optional "file" and "notes" fields
 */
export const submitMilestone = async (projectId, templateId, formData) => {
  // Passing FormData — axios detects it and sets Content-Type: multipart/form-data
  // with the correct boundary automatically.
  const response = await api.post(
    `/projects/${projectId}/milestones/${templateId}/submit`,
    formData,
  );
  return response.data.data;
};

/**
 * GET /api/projects/:projectId/milestones/:templateId
 * Returns full detail for one milestone + submission + feedback.
 */
export const getMilestoneDetail = async (projectId, templateId) => {
  const response = await api.get(
    `/projects/${projectId}/milestones/${templateId}`,
  );
  return response.data.data;
};


/**
 * GET /api/milestones/supervisor-view
 * Supervisor — get milestone submissions from assigned projects.
 */
export const getSupervisorMilestones = async () => {
  const response = await api.get("/milestones/supervisor-view");
  return response.data.data;
};