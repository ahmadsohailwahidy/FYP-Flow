import api from "./api";

/**
 * POST /api/milestones/:submissionId/feedback
 * Supervisor posts feedback on a submission.
 * @param {number} submissionId
 * @param {{ comments: string, status_given: string }} feedbackData
 */
export const postFeedback = async (submissionId, feedbackData) => {
  const response = await api.post(
    `/milestones/${submissionId}/feedback`,
    feedbackData,
  );
  return response.data.data;
};

/**
 * GET /api/milestones/:submissionId/feedback
 * Returns all feedback for a submission.
 */
export const getFeedback = async (submissionId) => {
  const response = await api.get(`/milestones/${submissionId}/feedback`);
  return response.data.data;
};
