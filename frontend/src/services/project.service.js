import api from "./api";

const unwrap = (response) => response.data?.data || response.data;

const buildProjectFormData = ({ title, abstract, category, file }) => {
  const formData = new FormData();

  formData.append("title", title || "");
  formData.append("abstract", abstract || "");
  formData.append("category", category || "");

  if (file) {
    formData.append("file", file);
  }

  return formData;
};

/**
 * Student — get logged-in student's project.
 */
export const getMyProject = async () => {
  const response = await api.get("/projects/my");
  return unwrap(response);
};

/**
 * Alias for pages that use plural name.
 */
export const getMyProjects = async () => {
  const response = await api.get("/projects/my");
  const data = unwrap(response);

  if (!data) return [];

  if (Array.isArray(data)) return data;

  if (Array.isArray(data.projects)) return data.projects;

  if (data.project) return [data.project];

  if (data.id) return [data];

  return [];
};

/**
 * Student — create project and upload first proposal.
 */
export const createMyProject = async (payload) => {
  const formData = buildProjectFormData(payload);

  const response = await api.post("/projects/my", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return unwrap(response);
};

/**
 * Student — update project basic information.
 */
export const updateMyProject = async (projectId, payload) => {
  const response = await api.patch(`/projects/my/${projectId}`, {
    title: payload.title,
    abstract: payload.abstract,
    category: payload.category,
  });

  return unwrap(response);
};

/**
 * Student — submit or resubmit proposal file.
 */
export const submitProjectProposal = async (projectId, payload) => {
  const formData = buildProjectFormData(payload);

  const response = await api.post(
    `/projects/${projectId}/proposals`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrap(response);
};

/**
 * Student — cancel own draft project.
 */
export const cancelMyProject = async (projectId) => {
  const response = await api.patch(`/projects/my/${projectId}/cancel`);
  return unwrap(response);
};

/**
 * Admin gets all projects.
 * Supervisor gets only assigned projects.
 */
export const getProjects = async () => {
  const response = await api.get("/projects");
  return unwrap(response);
};

/**
 * Admin assigns/reassigns supervisor to project.
 */
export const assignSupervisor = async (projectId, supervisorId) => {
  const response = await api.patch(`/projects/${projectId}/supervisor`, {
    supervisor_id: supervisorId,
  });

  return unwrap(response);
};

/**
 * Get presentation schedule for a specific project.
 */
export const getProjectPresentation = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/presentation`);
  return unwrap(response);
};


/**
 * Supervisor — get assigned projects with latest proposal.
 */
export const getSupervisorProposals = async () => {
  const response = await api.get("/projects/supervisor/proposals");
  return unwrap(response);
};

/**
 * Supervisor — review latest proposal.
 */
export const reviewProjectProposal = async (
  projectId,
  proposalId,
  payload,
) => {
  const response = await api.patch(
    `/projects/${projectId}/proposals/${proposalId}/review`,
    {
      status: payload.status,
      review_comments: payload.reviewComments || payload.review_comments || "",
    },
  );

  return unwrap(response);
};

/**
 * Supervisor — get students/projects assigned to supervisor.
 */
export const getSupervisorStudents = async () => {
  const response = await api.get("/projects/supervisor/students");
  return unwrap(response);
};

/**
 * Admin — publish project to student project portal.
 */
export const publishProjectToPortal = async (projectId) => {
  const response = await api.patch(`/projects/${projectId}/publish`);
  return unwrap(response);
};

/**
 * Admin — unpublish project from student project portal.
 */
export const unpublishProjectFromPortal = async (projectId) => {
  const response = await api.patch(`/projects/${projectId}/unpublish`);
  return unwrap(response);
};