const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");
const { createNotification } = require("../utils/notification.utils");

/**
 * POST /api/milestones/:submissionId/feedback
 * Supervisor only — post feedback and update the submission status.
 * Body: { comments, status_given: "accepted" | "needs_improvement" }
 */
const postFeedback = async (req, res, next) => {
  try {
    const submissionId = parseInt(req.params.submissionId, 10);
    const { comments, status_given } = req.body;

    // Fetch submission with project context
    const submission = await prisma.milestoneSubmission.findUnique({
      where: { id: submissionId },
      include: {
        project: true,
        milestoneTemplate: true,
      },
    });

    if (!submission) {
      return sendError(res, "Milestone submission not found.", 404);
    }

    // Supervisor must be assigned to this project
    if (submission.project.supervisorId !== req.user.userId) {
      return sendError(
        res,
        "You are not the assigned supervisor for this project.",
        403,
      );
    }

    // Submission must be in a reviewable state
if (!["submitted", "late", "needs_improvement"].includes(submission.status)) {
  return sendError(
    res,
    `Cannot post feedback on a milestone with status '${submission.status}'.`,
    400,
  );
}

    // Create the feedback record
    const feedback = await prisma.feedback.create({
      data: {
        milestoneSubmissionId: submissionId,
        projectId: submission.projectId,
        supervisorId: req.user.userId,
        comments: comments.trim(),
        statusGiven: status_given,
      },
      include: {
        supervisor: { select: { id: true, fullName: true } },
      },
    });

    // Update the submission status to match the feedback decision
    await prisma.milestoneSubmission.update({
      where: { id: submissionId },
      data: { status: status_given },
    });

    // Notify the student who submitted
    const statusLabel =
      status_given === "accepted"
        ? "Accepted ✓"
        : "Needs Improvement — please revise";
    await createNotification(
      submission.submittedBy,
      `Your submission for "${submission.milestoneTemplate.name}" has been reviewed: ${statusLabel}`,
      "feedback_posted",
      submission.projectId,
    );

    return sendSuccess(res, feedback, "Feedback submitted successfully.", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/milestones/:submissionId/feedback
 * Student or Supervisor — get all feedback for a submission, newest first.
 */
const getFeedback = async (req, res, next) => {
  try {
    const submissionId = parseInt(req.params.submissionId, 10);

    const submission = await prisma.milestoneSubmission.findUnique({
      where: { id: submissionId },
      include: { project: true },
    });

    if (!submission) {
      return sendError(res, "Milestone submission not found.", 404);
    }

    // Students can only view feedback for their own project
    if (req.user.role === "student") {
      const isMember = await prisma.projectMember.findFirst({
        where: { projectId: submission.projectId, userId: req.user.userId },
      });
      if (submission.project.createdBy !== req.user.userId && !isMember) {
        return sendError(
          res,
          "You do not have access to this submission.",
          403,
        );
      }
    } else if (req.user.role === "supervisor") {
      if (submission.project.supervisorId !== req.user.userId) {
        return sendError(
          res,
          "You are not the assigned supervisor for this project.",
          403,
        );
      }
    }

    const feedbackList = await prisma.feedback.findMany({
      where: { milestoneSubmissionId: submissionId },
      orderBy: { createdAt: "desc" },
      include: {
        supervisor: { select: { id: true, fullName: true } },
      },
    });

    return sendSuccess(res, feedbackList, "Feedback retrieved successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = { postFeedback, getFeedback };
