const prisma = require("../config/prisma");

const getAuthUserId = (req) => {
  return req.user?.id || req.user?.userId || req.user?.user_id;
};

const toNumber = (value) => {
  if (value === null || value === undefined) return 0;
  return Number(value);
};

const roundTwo = (value) => {
  const numberValue = toNumber(value);
  return Math.round(numberValue * 100) / 100;
};

const sendSuccess = (
  res,
  data,
  message = "Dashboard statistics fetched successfully",
) => {
  return res.status(200).json({
    success: true,
    message,
    data,
  });
};

const sendError = (res, statusCode, message) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// GET /api/dashboard/admin
const getAdminDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalSupervisors,
      totalEvaluators,
      totalProjects,
      activeProjects,
      totalMilestoneSubmissions,
      totalEvaluations,
      submittedEvaluations,
      totalPresentations,
      publishedPresentations,
      draftPresentations,
      cancelledPresentations,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "student" } }),
      prisma.user.count({ where: { role: "supervisor" } }),
      prisma.user.count({ where: { role: "evaluator" } }),
      prisma.project.count(),
      prisma.project.count({ where: { status: "active" } }),
      prisma.milestoneSubmission.count(),
      prisma.evaluation.count(),
      prisma.evaluation.count({ where: { status: "submitted" } }),
      prisma.presentationSchedule.count(),
      prisma.presentationSchedule.count({ where: { status: "published" } }),
      prisma.presentationSchedule.count({ where: { status: "draft" } }),
      prisma.presentationSchedule.count({ where: { status: "cancelled" } }),
    ]);

    return sendSuccess(res, {
      totalUsers,
      totalStudents,
      totalSupervisors,
      totalEvaluators,
      totalProjects,
      activeProjects,
      totalMilestoneSubmissions,
      totalEvaluations,
      submittedEvaluations,
      totalPresentations,
      publishedPresentations,
      draftPresentations,
      cancelledPresentations,
    });
  } catch (error) {
    console.error("Admin dashboard stats error:", error);
    return sendError(res, 500, "Failed to fetch admin dashboard statistics");
  }
};

// GET /api/dashboard/student
const getStudentDashboardStats = async (req, res) => {
  try {
    const userId = Number(getAuthUserId(req));

    if (!userId) {
      return sendError(res, 401, "Unauthorized user");
    }

    const studentProjects = await prisma.project.findMany({
      where: {
        OR: [
          { createdBy: userId },
          {
            members: {
              some: {
                userId,
              },
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

    const projectIds = studentProjects.map((project) => project.id);
    const safeProjectIds = projectIds.length > 0 ? projectIds : [-1];

    const [
      submittedProposals,
      milestoneSubmissions,
      pendingMilestones,
      acceptedMilestones,
      feedbackReceived,
      myPresentationSchedule,
      evaluationAverage,
    ] = await Promise.all([
      prisma.proposal.count({
        where: {
          submittedBy: userId,
          submittedAt: {
            not: null,
          },
        },
      }),

      prisma.milestoneSubmission.count({
        where: {
          submittedBy: userId,
        },
      }),

      prisma.milestoneSubmission.count({
        where: {
          submittedBy: userId,
          status: {
            in: ["not_submitted", "submitted", "late", "needs_improvement"],
          },
        },
      }),

      prisma.milestoneSubmission.count({
        where: {
          submittedBy: userId,
          status: "accepted",
        },
      }),

      prisma.feedback.count({
        where: {
          projectId: {
            in: safeProjectIds,
          },
        },
      }),

      prisma.presentationSchedule.count({
        where: {
          projectId: {
            in: safeProjectIds,
          },
          status: "published",
        },
      }),

      prisma.evaluation.aggregate({
        where: {
          projectId: {
            in: safeProjectIds,
          },
          status: "submitted",
          totalScore: {
            not: null,
          },
        },
        _avg: {
          totalScore: true,
        },
      }),
    ]);

    return sendSuccess(res, {
      myProjects: studentProjects.length,
      submittedProposals,
      milestoneSubmissions,
      pendingMilestones,
      acceptedMilestones,
      feedbackReceived,
      myPresentationSchedule,
      averageEvaluationScore: roundTwo(evaluationAverage?._avg?.totalScore),
    });
  } catch (error) {
    console.error("Student dashboard stats error:", error);
    return sendError(res, 500, "Failed to fetch student dashboard statistics");
  }
};

// GET /api/dashboard/supervisor
const getSupervisorDashboardStats = async (req, res) => {
  try {
    const userId = Number(getAuthUserId(req));

    if (!userId) {
      return sendError(res, 401, "Unauthorized user");
    }

    const [
      assignedProjects,
      pendingProposals,
      pendingMilestoneReviews,
      feedbackGiven,
      assignedProjectPresentations,
    ] = await Promise.all([
      prisma.project.count({
        where: {
          supervisorId: userId,
        },
      }),

      prisma.proposal.count({
        where: {
          project: {
            supervisorId: userId,
          },
          status: {
            in: ["submitted", "resubmitted"],
          },
        },
      }),

      prisma.milestoneSubmission.count({
        where: {
          project: {
            supervisorId: userId,
          },
          status: {
            in: ["submitted", "late"],
          },
        },
      }),

      prisma.feedback.count({
        where: {
          supervisorId: userId,
        },
      }),

      prisma.presentationSchedule.count({
        where: {
          project: {
            supervisorId: userId,
          },
          status: "published",
        },
      }),
    ]);

    return sendSuccess(res, {
      assignedProjects,
      pendingProposals,
      pendingMilestoneReviews,
      feedbackGiven,
      assignedProjectPresentations,
    });
  } catch (error) {
    console.error("Supervisor dashboard stats error:", error);
    return sendError(
      res,
      500,
      "Failed to fetch supervisor dashboard statistics",
    );
  }
};

// GET /api/dashboard/evaluator
const getEvaluatorDashboardStats = async (req, res) => {
  try {
    const userId = Number(getAuthUserId(req));

    if (!userId) {
      return sendError(res, 401, "Unauthorized user");
    }

    const [
      assignedEvaluations,
      pendingEvaluations,
      submittedEvaluations,
      evaluationAverage,
      publishedPresentations,
    ] = await Promise.all([
      prisma.evaluation.count({
        where: {
          evaluatorId: userId,
        },
      }),

      prisma.evaluation.count({
        where: {
          evaluatorId: userId,
          status: "pending",
        },
      }),

      prisma.evaluation.count({
        where: {
          evaluatorId: userId,
          status: "submitted",
        },
      }),

      prisma.evaluation.aggregate({
        where: {
          evaluatorId: userId,
          status: "submitted",
          totalScore: {
            not: null,
          },
        },
        _avg: {
          totalScore: true,
        },
      }),

      prisma.presentationSchedule.count({
        where: {
          status: "published",
        },
      }),
    ]);

    return sendSuccess(res, {
      assignedEvaluations,
      pendingEvaluations,
      submittedEvaluations,
      averageScore: roundTwo(evaluationAverage?._avg?.totalScore),
      publishedPresentations,
    });
  } catch (error) {
    console.error("Evaluator dashboard stats error:", error);
    return sendError(
      res,
      500,
      "Failed to fetch evaluator dashboard statistics",
    );
  }
};

module.exports = {
  getAdminDashboardStats,
  getStudentDashboardStats,
  getSupervisorDashboardStats,
  getEvaluatorDashboardStats,
};
