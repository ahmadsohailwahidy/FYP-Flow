const fs = require("fs");
const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");
const { createNotification } = require("../utils/notification.utils");

const cleanupFile = (req) => {
  if (req.file?.path) {
    fs.unlink(req.file.path, () => {});
  }
};

const cleanString = (value) => {
  if (typeof value !== "string") return "";
  return value.trim();
};

const nullableString = (value) => {
  const cleaned = cleanString(value);
  return cleaned || null;
};

const getProposalFileUrl = (req) => {
  if (!req.file) return null;
  return `/uploads/proposals/${req.file.filename}`;
};

const getStudentAccessibleProjectWhere = (userId) => ({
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
});

const getProjectWithDetails = async (projectId) => {
  return prisma.project.findUnique({
    where: { id: projectId },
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
      members: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              department: true,
              registrationNumber: true,
            },
          },
        },
      },
      proposals: {
        orderBy: { version: "desc" },
        include: {
          submitter: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          reviewer: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      },
      milestoneSubmissions: {
        orderBy: { updatedAt: "desc" },
        include: {
          milestoneTemplate: {
            select: {
              id: true,
              name: true,
              dueDate: true,
              orderIndex: true,
            },
          },
          feedback: {
            orderBy: { createdAt: "desc" },
            include: {
              supervisor: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                },
              },
            },
          },
        },
      },
      feedback: {
        orderBy: { createdAt: "desc" },
        include: {
          supervisor: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          milestoneSubmission: {
            include: {
              milestoneTemplate: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      evaluations: {
        orderBy: { createdAt: "desc" },
        include: {
          evaluator: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          rubric: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      schedule: true,
      _count: {
        select: {
          members: true,
          proposals: true,
          milestoneSubmissions: true,
          feedback: true,
          evaluations: true,
        },
      },
    },
  });
};

const verifyStudentProjectAccess = async (projectId, userId) => {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      ...getStudentAccessibleProjectWhere(userId),
    },
    include: {
      proposals: {
        orderBy: { version: "desc" },
        take: 1,
      },
    },
  });
};

/**
 * GET /api/projects/my
 * Student only — returns the logged-in student's current project with details.
 */
const getMyProject = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const project = await prisma.project.findFirst({
      where: {
        ...getStudentAccessibleProjectWhere(userId),
        status: {
          not: "cancelled",
        },
      },
      select: {
        id: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!project) {
      return sendSuccess(res, null, "No project found for this student.");
    }

    const fullProject = await getProjectWithDetails(project.id);

    return sendSuccess(res, fullProject, "Student project retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects/my
 * Student only — create project + upload first proposal.
 * multipart/form-data:
 *   title, abstract, category?, file
 */
const createMyProject = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const title = cleanString(req.body.title);
    const abstract = cleanString(req.body.abstract);
    const category = nullableString(req.body.category);
    const documentUrl = getProposalFileUrl(req);

    if (!title) {
      cleanupFile(req);
      return sendError(res, "Project title is required.", 400);
    }

    if (!abstract) {
      cleanupFile(req);
      return sendError(res, "Project abstract is required.", 400);
    }

    if (!documentUrl) {
      cleanupFile(req);
      return sendError(res, "Proposal file is required.", 400);
    }

    const existingProject = await prisma.project.findFirst({
      where: {
        ...getStudentAccessibleProjectWhere(userId),
        status: {
          not: "cancelled",
        },
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (existingProject) {
      cleanupFile(req);
      return sendError(
        res,
        "You already have an active project. You cannot create another project until the current one is cancelled or completed.",
        409,
      );
    }

    const createdProject = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          title,
          abstract,
          category,
          status: "draft",
          createdBy: userId,
        },
      });

      await tx.projectMember.create({
        data: {
          projectId: project.id,
          userId,
          roleInTeam: "leader",
        },
      });

      await tx.proposal.create({
        data: {
          projectId: project.id,
          submittedBy: userId,
          version: 1,
          documentUrl,
          title,
          abstract,
          status: "submitted",
          submittedAt: new Date(),
        },
      });

      return project;
    });

    const fullProject = await getProjectWithDetails(createdProject.id);

    return sendSuccess(
      res,
      fullProject,
      "Project created and proposal submitted successfully.",
      201,
    );
  } catch (err) {
    cleanupFile(req);
    next(err);
  }
};

/**
 * PATCH /api/projects/my/:id
 * Student only — update own project basic information.
 */
const updateMyProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await verifyStudentProjectAccess(projectId, userId);

    if (!project) {
      return sendError(res, "Project not found or access denied.", 404);
    }

    if (project.status === "completed" || project.status === "cancelled") {
      return sendError(
        res,
        "Completed or cancelled projects cannot be updated.",
        400,
      );
    }

    const latestProposal = project.proposals?.[0];

    if (latestProposal?.status === "approved") {
      return sendError(
        res,
        "This project has an approved proposal and cannot be edited from this page.",
        400,
      );
    }

    const title = cleanString(req.body.title);
    const abstract = cleanString(req.body.abstract);
    const category = nullableString(req.body.category);

    if (!title) {
      return sendError(res, "Project title is required.", 400);
    }

    if (!abstract) {
      return sendError(res, "Project abstract is required.", 400);
    }

    await prisma.project.update({
      where: { id: projectId },
      data: {
        title,
        abstract,
        category,
      },
    });

    const fullProject = await getProjectWithDetails(projectId);

    return sendSuccess(res, fullProject, "Project updated successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects/:id/proposals
 * Student only — submit or resubmit proposal file.
 * multipart/form-data:
 *   title, abstract, file
 */
const submitProjectProposal = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      cleanupFile(req);
      return sendError(res, "Invalid project id.", 400);
    }

    const title = cleanString(req.body.title);
    const abstract = cleanString(req.body.abstract);
    const documentUrl = getProposalFileUrl(req);

    if (!title) {
      cleanupFile(req);
      return sendError(res, "Proposal title is required.", 400);
    }

    if (!abstract) {
      cleanupFile(req);
      return sendError(res, "Proposal abstract is required.", 400);
    }

    if (!documentUrl) {
      cleanupFile(req);
      return sendError(res, "Proposal file is required.", 400);
    }

    const project = await verifyStudentProjectAccess(projectId, userId);

    if (!project) {
      cleanupFile(req);
      return sendError(res, "Project not found or access denied.", 404);
    }

    if (project.status === "completed" || project.status === "cancelled") {
      cleanupFile(req);
      return sendError(
        res,
        "You cannot submit a proposal for a completed or cancelled project.",
        400,
      );
    }

    const latestProposal = project.proposals?.[0];

    if (
      latestProposal &&
      ["submitted", "resubmitted", "approved"].includes(latestProposal.status)
    ) {
      cleanupFile(req);

      if (latestProposal.status === "approved") {
        return sendError(
          res,
          "This proposal is already approved and cannot be resubmitted.",
          400,
        );
      }

      return sendError(
        res,
        "Your latest proposal is already submitted and waiting for supervisor review.",
        400,
      );
    }

    const nextVersion = latestProposal ? latestProposal.version + 1 : 1;
    const nextStatus = nextVersion > 1 ? "resubmitted" : "submitted";

    await prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: projectId },
        data: {
          title,
          abstract,
        },
      });

      await tx.proposal.create({
        data: {
          projectId,
          submittedBy: userId,
          version: nextVersion,
          documentUrl,
          title,
          abstract,
          status: nextStatus,
          submittedAt: new Date(),
        },
      });
    });

    if (project.supervisorId) {
      await createNotification(
        project.supervisorId,
        `A proposal has been ${nextVersion > 1 ? "resubmitted" : "submitted"} for the project: "${project.title}".`,
        "general",
        projectId,
      );
    }

    const fullProject = await getProjectWithDetails(projectId);

    return sendSuccess(
      res,
      fullProject,
      nextVersion > 1
        ? "Proposal resubmitted successfully."
        : "Proposal submitted successfully.",
      201,
    );
  } catch (err) {
    cleanupFile(req);
    next(err);
  }
};

/**
 * PATCH /api/projects/my/:id/cancel
 * Student only — cancel own draft project.
 */
const cancelMyProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const userId = req.user.userId;

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        createdBy: userId,
      },
      include: {
        proposals: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    if (!project) {
      return sendError(res, "Project not found or access denied.", 404);
    }

    if (project.status === "completed") {
      return sendError(res, "Completed projects cannot be cancelled.", 400);
    }

    if (project.status === "cancelled") {
      return sendError(res, "This project is already cancelled.", 400);
    }

    const latestProposal = project.proposals?.[0];

    if (latestProposal?.status === "approved" || project.status === "active") {
      return sendError(
        res,
        "Approved or active projects cannot be cancelled by the student.",
        400,
      );
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        status: "cancelled",
      },
    });

    return sendSuccess(res, updated, "Project cancelled successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects
 * Admin gets all projects.
 * Supervisor gets only assigned projects.
 */
const getProjects = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    const where = role === "supervisor" ? { supervisorId: userId } : {};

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
        _count: {
          select: { members: true },
        },
        proposals: {
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            status: true,
            version: true,
            title: true,
            submittedAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sendSuccess(res, projects, "Projects retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/projects/:id/supervisor
 * Admin assigns/reassigns supervisor.
 */
const assignSupervisor = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const { supervisor_id } = req.body;

    if (
      supervisor_id === undefined ||
      supervisor_id === null ||
      supervisor_id === ""
    ) {
      return sendError(res, "supervisor_id is required.", 400);
    }

    const supervisorId = parseInt(supervisor_id, 10);

    if (isNaN(supervisorId) || supervisorId <= 0) {
      return sendError(
        res,
        "supervisor_id must be a valid positive integer.",
        400,
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, title: true, supervisorId: true },
    });

    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    const supervisor = await prisma.user.findUnique({
      where: { id: supervisorId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        department: true,
        staffNumber: true,
      },
    });

    if (!supervisor) {
      return sendError(res, "The selected user was not found.", 404);
    }

    if (supervisor.role !== "supervisor") {
      return sendError(
        res,
        `The selected user has the role '${supervisor.role}'. Only users with the 'supervisor' role can be assigned to projects.`,
        400,
      );
    }

    if (supervisor.status !== "active") {
      return sendError(
        res,
        "The selected supervisor account is inactive. Only active supervisors can be assigned.",
        400,
      );
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: { supervisorId },
      include: {
        creator: {
          select: { id: true, fullName: true, email: true },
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
        _count: {
          select: { members: true },
        },
      },
    });

    const isReassignment =
      project.supervisorId !== null && project.supervisorId !== supervisorId;

    await createNotification(
      supervisorId,
      isReassignment
        ? `You have been reassigned to supervise the project: "${project.title}".`
        : `You have been assigned to supervise the project: "${project.title}".`,
      "general",
      projectId,
    );

    return sendSuccess(
      res,
      updated,
      isReassignment
        ? "Supervisor reassigned successfully."
        : "Supervisor assigned successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects/supervisor/proposals
 * Supervisor only — returns assigned projects with latest proposal details.
 */
const getSupervisorProposals = async (req, res, next) => {
  try {
    const supervisorId = req.user.userId;

    const projects = await prisma.project.findMany({
      where: {
        supervisorId,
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
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                registrationNumber: true,
              },
            },
          },
        },
        proposals: {
          orderBy: { version: "desc" },
          take: 1,
          include: {
            submitter: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
            reviewer: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            milestoneSubmissions: true,
            feedback: true,
            evaluations: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return sendSuccess(
      res,
      projects,
      "Supervisor proposal projects retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/projects/:id/proposals/:proposalId/review
 * Supervisor only — approve, reject, or request revision for latest proposal.
 * Body: { status: "approved" | "rejected" | "revision_requested", review_comments }
 */
const reviewProjectProposal = async (req, res, next) => {
  try {
    const supervisorId = req.user.userId;
    const projectId = parseInt(req.params.id, 10);
    const proposalId = parseInt(req.params.proposalId, 10);

    const status = cleanString(req.body.status);
    const reviewComments = cleanString(
      req.body.review_comments || req.body.reviewComments,
    );

    const allowedStatuses = ["approved", "rejected", "revision_requested"];

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    if (isNaN(proposalId) || proposalId <= 0) {
      return sendError(res, "Invalid proposal id.", 400);
    }

    if (!allowedStatuses.includes(status)) {
      return sendError(
        res,
        "Review status must be approved, rejected, or revision_requested.",
        400,
      );
    }

    if (status !== "approved" && !reviewComments) {
      return sendError(
        res,
        "Review comments are required when rejecting or requesting revision.",
        400,
      );
    }

    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            status: true,
            supervisorId: true,
          },
        },
        submitter: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!proposal) {
      return sendError(res, "Proposal not found.", 404);
    }

    if (proposal.projectId !== projectId) {
      return sendError(
        res,
        "This proposal does not belong to the selected project.",
        400,
      );
    }

    if (proposal.project.supervisorId !== supervisorId) {
      return sendError(
        res,
        "You are not the assigned supervisor for this project.",
        403,
      );
    }

    const latestProposal = await prisma.proposal.findFirst({
      where: { projectId },
      orderBy: { version: "desc" },
      select: { id: true, status: true },
    });

    if (!latestProposal || latestProposal.id !== proposalId) {
      return sendError(res, "Only the latest proposal can be reviewed.", 400);
    }

    if (!["submitted", "resubmitted"].includes(proposal.status)) {
      return sendError(
        res,
        `Cannot review a proposal with status '${proposal.status}'.`,
        400,
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.proposal.update({
        where: { id: proposalId },
        data: {
          status,
          reviewComments: reviewComments || null,
          reviewedBy: supervisorId,
          reviewedAt: new Date(),
        },
      });

      await tx.project.update({
        where: { id: projectId },
        data: {
          status: status === "approved" ? "active" : "draft",
        },
      });
    });

    const statusLabel =
      status === "approved"
        ? "approved"
        : status === "rejected"
          ? "rejected"
          : "sent back for revision";

    await createNotification(
      proposal.submittedBy,
      `Your proposal for "${proposal.project.title}" has been ${statusLabel}.`,
      "proposal_reviewed",
      projectId,
    );

    const updatedProject = await getProjectWithDetails(projectId);

    return sendSuccess(
      res,
      updatedProject,
      `Proposal ${statusLabel} successfully.`,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects/supervisor/students
 * Supervisor only — returns students/projects assigned to this supervisor.
 */
const getSupervisorStudents = async (req, res, next) => {
  try {
    const supervisorId = req.user.userId;

    const projects = await prisma.project.findMany({
      where: {
        supervisorId,
        status: {
          not: "cancelled",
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
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                department: true,
                registrationNumber: true,
              },
            },
          },
        },
        proposals: {
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            status: true,
            version: true,
            title: true,
            submittedAt: true,
            reviewedAt: true,
          },
        },
        milestoneSubmissions: {
          include: {
            milestoneTemplate: {
              select: {
                id: true,
                name: true,
                orderIndex: true,
                dueDate: true,
              },
            },
            feedback: {
              select: {
                id: true,
                statusGiven: true,
                createdAt: true,
              },
            },
          },
        },
        feedback: {
          select: {
            id: true,
            createdAt: true,
          },
        },
        evaluations: {
          select: {
            id: true,
            status: true,
            totalScore: true,
            submittedAt: true,
          },
        },
        schedule: true,
        _count: {
          select: {
            members: true,
            proposals: true,
            milestoneSubmissions: true,
            feedback: true,
            evaluations: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return sendSuccess(
      res,
      projects,
      "Supervisor students retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/projects/:id/publish
 * Admin only — publish approved/active project to portal.
 */
const publishProjectToPortal = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        proposals: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    if (!["active", "completed"].includes(project.status)) {
      return sendError(
        res,
        "Only active or completed projects can be published to the portal.",
        400,
      );
    }

    const latestProposal = project.proposals?.[0];

    if (!latestProposal || latestProposal.status !== "approved") {
      return sendError(
        res,
        "Only projects with an approved proposal can be published.",
        400,
      );
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        isPublished: true,
        publishedAt: new Date(),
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
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            status: true,
            version: true,
            title: true,
            submittedAt: true,
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    await createNotification(
      project.createdBy,
      `Your project "${project.title}" has been published in the Project Portal.`,
      "general",
      projectId,
    );

    return sendSuccess(res, updated, "Project published to portal successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/projects/:id/unpublish
 * Admin only — remove project from portal.
 */
const unpublishProjectFromPortal = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);

    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project id.", 400);
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        title: true,
        createdBy: true,
      },
    });

    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        isPublished: false,
        publishedAt: null,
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
          orderBy: { version: "desc" },
          take: 1,
          select: {
            id: true,
            status: true,
            version: true,
            title: true,
            submittedAt: true,
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    await createNotification(
      project.createdBy,
      `Your project "${project.title}" has been removed from the Project Portal.`,
      "general",
      projectId,
    );

    return sendSuccess(
      res,
      updated,
      "Project unpublished from portal successfully.",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyProject,
  createMyProject,
  updateMyProject,
  submitProjectProposal,
  cancelMyProject,
  getProjects,
  assignSupervisor,
  getSupervisorProposals,
  reviewProjectProposal,
  getSupervisorStudents,
  publishProjectToPortal,
  unpublishProjectFromPortal,
};