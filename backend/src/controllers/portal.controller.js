const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");

const getAverageScore = (evaluations = []) => {
  const submittedScores = evaluations
    .filter(
      (evaluation) =>
        evaluation.status === "submitted" && evaluation.totalScore,
    )
    .map((evaluation) => Number(evaluation.totalScore));

  if (submittedScores.length === 0) return null;

  const total = submittedScores.reduce((sum, score) => sum + score, 0);
  return Number((total / submittedScores.length).toFixed(2));
};

const mapPortalProject = (project, userId) => {
  const latestProposal = project.proposals?.[0] || null;

  return {
    id: project.id,
    title: project.title,
    abstract: project.abstract,
    category: project.category,
    status: project.status,
    isPublished: project.isPublished,
    publishedAt: project.publishedAt,
    createdAt: project.createdAt,

    student: project.creator,
    supervisor: project.supervisor,

    latestProposal,
    averageScore: getAverageScore(project.evaluations),

    likesCount: project._count?.likes || 0,
    commentsCount: project._count?.comments || 0,
    likedByMe: Array.isArray(project.likes)
      ? project.likes.some((like) => like.userId === userId)
      : false,
  };
};

/**
 * GET /api/portal/projects
 * Authenticated users — list published projects.
 */
const listPortalProjects = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { search, category } = req.query;

    const where = {
      isPublished: true,
      status: {
        in: ["active", "completed"],
      },
    };

    if (category && category !== "all") {
      where.category = {
        contains: category,
        mode: "insensitive",
      };
    }

    if (search && search.trim()) {
      const q = search.trim();

      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { abstract: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { creator: { fullName: { contains: q, mode: "insensitive" } } },
        { supervisor: { fullName: { contains: q, mode: "insensitive" } } },
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            registrationNumber: true,
          },
        },
        supervisor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            staffNumber: true,
          },
        },
        proposals: {
          where: {
            status: "approved",
          },
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            title: true,
            abstract: true,
            documentUrl: true,
            version: true,
            status: true,
            submittedAt: true,
          },
        },
        evaluations: {
          select: {
            id: true,
            status: true,
            totalScore: true,
          },
        },
        likes: {
          where: {
            userId,
          },
          select: {
            id: true,
            userId: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    });

    return sendSuccess(
      res,
      projects.map((project) => mapPortalProject(project, userId)),
      "Published projects retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/portal/projects/:id
 * Authenticated users — project detail with comments.
 */
const getPortalProjectDetail = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        isPublished: true,
        status: {
          in: ["active", "completed"],
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            registrationNumber: true,
          },
        },
        supervisor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            department: true,
            staffNumber: true,
          },
        },
        proposals: {
          where: {
            status: "approved",
          },
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            title: true,
            abstract: true,
            documentUrl: true,
            version: true,
            status: true,
            submittedAt: true,
            reviewedAt: true,
          },
        },
        evaluations: {
          where: {
            status: "submitted",
          },
          select: {
            id: true,
            status: true,
            totalScore: true,
            remarks: true,
            submittedAt: true,
            evaluator: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
        schedule: true,
        likes: {
          where: {
            userId,
          },
          select: {
            id: true,
            userId: true,
          },
        },
        comments: {
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                role: true,
                department: true,
              },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    });

    if (!project) {
      return sendError(res, "Published project not found.", 404);
    }

    return sendSuccess(
      res,
      {
        ...mapPortalProject(project, userId),
        evaluations: project.evaluations,
        schedule: project.schedule,
        comments: project.comments,
      },
      "Published project detail retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/portal/projects/:id/like
 * Student only — like a published project.
 */
const likePortalProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        isPublished: true,
        status: {
          in: ["active", "completed"],
        },
      },
      select: {
        id: true,
        createdBy: true,
      },
    });

    if (!project) {
      return sendError(res, "Published project not found.", 404);
    }

    if (project.createdBy === userId) {
      return sendError(res, "You cannot like your own project.", 400);
    }

    await prisma.projectLike.upsert({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
      update: {},
      create: {
        projectId,
        userId,
      },
    });

    return sendSuccess(res, null, "Project liked successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/portal/projects/:id/like
 * Student only — unlike a published project.
 */
const unlikePortalProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    await prisma.projectLike.deleteMany({
      where: {
        projectId,
        userId,
      },
    });

    return sendSuccess(res, null, "Project unliked successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/portal/projects/:id/comments
 * Student only — add comment to a published project.
 */
const createPortalComment = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;
    const comment = req.body.comment?.trim();

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    if (!comment) {
      return sendError(res, "Comment is required.", 400);
    }

    if (comment.length > 1000) {
      return sendError(res, "Comment cannot exceed 1000 characters.", 400);
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        isPublished: true,
        status: {
          in: ["active", "completed"],
        },
      },
      select: {
        id: true,
      },
    });

    if (!project) {
      return sendError(res, "Published project not found.", 404);
    }

    const created = await prisma.projectComment.create({
      data: {
        projectId,
        userId,
        comment,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            role: true,
            department: true,
          },
        },
      },
    });

    return sendSuccess(res, created, "Comment posted successfully.", 201);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPortalProjects,
  getPortalProjectDetail,
  likePortalProject,
  unlikePortalProject,
  createPortalComment,
};
