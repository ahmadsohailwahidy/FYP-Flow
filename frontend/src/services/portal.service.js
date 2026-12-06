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

export const getPortalProjects = async (params = {}) => {
  const response = await api.get("/portal/projects", {
    params: cleanParams(params),
  });

  return unwrap(response);
};

export const getPortalProjectDetail = async (projectId) => {
  const response = await api.get(`/portal/projects/${projectId}`);
  return unwrap(response);
};

export const likePortalProject = async (projectId) => {
  const response = await api.post(`/portal/projects/${projectId}/like`);
  return unwrap(response);
};

export const unlikePortalProject = async (projectId) => {
  const response = await api.delete(`/portal/projects/${projectId}/like`);
  return unwrap(response);
};

export const createPortalComment = async (projectId, comment) => {
  const response = await api.post(`/portal/projects/${projectId}/comments`, {
    comment,
  });

  return unwrap(response);
};
