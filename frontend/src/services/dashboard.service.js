import api from "./api";

const unwrap = (response) => response.data?.data || response.data;

export const getAdminDashboardStats = async () => {
  const response = await api.get("/dashboard/admin");
  return unwrap(response);
};

export const getStudentDashboardStats = async () => {
  const response = await api.get("/dashboard/student");
  return unwrap(response);
};

export const getSupervisorDashboardStats = async () => {
  const response = await api.get("/dashboard/supervisor");
  return unwrap(response);
};

export const getEvaluatorDashboardStats = async () => {
  const response = await api.get("/dashboard/evaluator");
  return unwrap(response);
};
