const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");
const { createNotification } = require("../utils/notification.utils");
const fs = require("fs");

// ─────────────────────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * verifyProjectAccess — checks that req.user is allowed to read
 * or act on the given project.
 * Returns the project if access is granted.
 * Sends an error response and returns null if not.
 */
const verifyProjectAccess = async (projectId, req, res) => {
  const project = await prisma.project.findUnique({ where: { id: projectId } });

  if (!project) {
    sendError(res, "Project not found.", 404);
    return null;
  }

  if (req.user.role === "student") {
    const isMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: req.user.userId },
    });
    if (project.createdBy !== req.user.userId && !isMember) {
      sendError(res, "You do not have access to this project.", 403);
      return null;
    }
  } else if (req.user.role === "supervisor") {
    if (project.supervisorId !== req.user.userId) {
      sendError(
        res,
        "You are not the assigned supervisor for this project.",
        403,
      );
      return null;
    }
  }
  // admin can access all projects

  return project;
};

/**
 * cleanupFile — safely delete a temp upload if a request fails
 * after multer already wrote the file to disk.
 */
const cleanupFile = (req) => {
  if (req.file?.path) {
    fs.unlink(req.file.path, () => {});
  }
};

// ─────────────────────────────────────────────────────────────
// MILESTONE TEMPLATES
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/milestone-templates
 * All authenticated users — returns templates ordered by orderIndex.
 */
const listTemplates = async (req, res, next) => {
  try {
    const templates = await prisma.milestoneTemplate.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        creator: { select: { id: true, fullName: true } },
      },
    });
    return sendSuccess(
      res,
      templates,
      "Milestone templates retrieved successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/milestone-templates
 * Admin only — create a new template.
 * Body: { name, description?, order_index, due_date, open_date? }
 */
const createTemplate = async (req, res, next) => {
  try {
    const { name, description, order_index, due_date, open_date } = req.body;

    const template = await prisma.milestoneTemplate.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        orderIndex: parseInt(order_index, 10),
        dueDate: new Date(due_date),
        openDate: open_date ? new Date(open_date) : null,
        createdBy: req.user.userId,
      },
    });

    return sendSuccess(
      res,
      template,
      "Milestone template created successfully",
      201,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/milestone-templates/:id
 * Admin only — update any editable field.
 */
const updateTemplate = async (req, res, next) => {
  try {
    const templateId = parseInt(req.params.id, 10);
    const { name, description, order_index, due_date, open_date } = req.body;

    const existing = await prisma.milestoneTemplate.findUnique({
      where: { id: templateId },
    });
    if (!existing) {
      return sendError(res, "Milestone template not found.", 404);
    }

    const updated = await prisma.milestoneTemplate.update({
      where: { id: templateId },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
        ...(order_index !== undefined && {
          orderIndex: parseInt(order_index, 10),
        }),
        ...(due_date !== undefined && { dueDate: new Date(due_date) }),
        ...(open_date !== undefined && {
          openDate: open_date ? new Date(open_date) : null,
        }),
      },
    });

    return sendSuccess(res, updated, "Milestone template updated successfully");
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// STUDENT PROJECT HELPER
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/projects/my
 * Student only — returns the student's project or null.
 * The frontend uses this to navigate to the correct milestone URL.
 * Returns a minimal project object (no sensitive data).
 */
const getStudentProject = async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        OR: [
          { createdBy: req.user.userId },
          { members: { some: { userId: req.user.userId } } },
        ],
      },
      select: {
        id: true,
        title: true,
        status: true,
        supervisorId: true,
        createdAt: true,
      },
    });

    return sendSuccess(
      res,
      project,
      project ? "Student project found." : "No project found for this student.",
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// PROJECT MILESTONES
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/projects/:id/milestones
 * Returns all templates merged with this project's submission data.
 * Each item has { template, submission } — submission is null if not yet submitted.
 */
const getProjectMilestones = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);

    const project = await verifyProjectAccess(projectId, req, res);
    if (!project) return; // response already sent

    const [templates, submissions] = await Promise.all([
      prisma.milestoneTemplate.findMany({ orderBy: { orderIndex: "asc" } }),
      prisma.milestoneSubmission.findMany({
        where: { projectId },
        include: {
          submitter: { select: { id: true, fullName: true } },
          feedback: {
            orderBy: { createdAt: "desc" },
            include: {
              supervisor: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
    ]);

    const milestones = templates.map((template) => ({
      template,
      submission:
        submissions.find((s) => s.milestoneTemplateId === template.id) || null,
    }));

    return sendSuccess(
      res,
      milestones,
      "Project milestones retrieved successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/projects/:id/milestones/:templateId/submit
 * Student only — create or update a milestone submission.
 * Accepts multipart/form-data: { notes?, file? }
 * At least one of notes or file must be provided.
 */
const submitMilestone = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const templateId = parseInt(req.params.templateId, 10);
    const notes = req.body.notes?.trim() || null;
    const fileUrl = req.file
      ? `/uploads/milestones/${req.file.filename}`
      : null;

    // Must supply at least notes or a file
    if (!notes && !fileUrl) {
      cleanupFile(req);
      return sendError(
        res,
        "At least one of file upload or notes must be provided.",
        400,
      );
    }

    // Verify student belongs to this project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) {
      cleanupFile(req);
      return sendError(res, "Project not found.", 404);
    }

    const isMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: req.user.userId },
    });
    if (project.createdBy !== req.user.userId && !isMember) {
      cleanupFile(req);
      return sendError(res, "You do not have access to this project.", 403);
    }

    // Verify template exists
    const template = await prisma.milestoneTemplate.findUnique({
      where: { id: templateId },
    });
    if (!template) {
      cleanupFile(req);
      return sendError(res, "Milestone template not found.", 404);
    }

    // Check if submission window is open
    const now = new Date();
    if (template.openDate && now < new Date(template.openDate)) {
      cleanupFile(req);
      return sendError(
        res,
        "The submission window for this milestone has not opened yet.",
        400,
      );
    }

    // Check for an existing submission
    const existing = await prisma.milestoneSubmission.findUnique({
      where: {
        milestoneTemplateId_projectId: {
          milestoneTemplateId: templateId,
          projectId,
        },
      },
    });

    // Cannot resubmit an already-accepted milestone
    if (existing?.status === "accepted") {
      cleanupFile(req);
      return sendError(
        res,
        "This milestone has already been accepted and cannot be resubmitted.",
        400,
      );
    }

    const getEndOfDay = (dateValue) => {
      const date = new Date(dateValue);
      date.setHours(23, 59, 59, 999);
      return date;
    };

    const isLate = now > getEndOfDay(template.dueDate);
    const newStatus = isLate ? "late" : "submitted";

    let submission;
    if (existing) {
      // Update the existing record
      submission = await prisma.milestoneSubmission.update({
        where: { id: existing.id },
        data: {
          notes: notes ?? existing.notes,
          fileUrl: fileUrl ?? existing.fileUrl,
          status: newStatus,
          submittedAt: now,
          submittedBy: req.user.userId,
        },
      });
    } else {
      // First submission
      submission = await prisma.milestoneSubmission.create({
        data: {
          milestoneTemplateId: templateId,
          projectId,
          submittedBy: req.user.userId,
          notes,
          fileUrl,
          status: newStatus,
          submittedAt: now,
        },
      });
    }

    // Notify the assigned supervisor
    if (project.supervisorId) {
      await createNotification(
        project.supervisorId,
        `Milestone "${template.name}" has been submitted and is ready for review.`,
        "general",
        projectId,
      );
    }

    return sendSuccess(
      res,
      submission,
      existing
        ? "Milestone resubmitted successfully."
        : "Milestone submitted successfully.",
      existing ? 200 : 201,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects/:id/milestones/:templateId
 * Get a single milestone submission with full feedback history.
 */
const getMilestoneDetail = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const templateId = parseInt(req.params.templateId, 10);

    const project = await verifyProjectAccess(projectId, req, res);
    if (!project) return;

    const submission = await prisma.milestoneSubmission.findUnique({
      where: {
        milestoneTemplateId_projectId: {
          milestoneTemplateId: templateId,
          projectId,
        },
      },
      include: {
        milestoneTemplate: true,
        submitter: { select: { id: true, fullName: true } },
        feedback: {
          orderBy: { createdAt: "desc" },
          include: {
            supervisor: { select: { id: true, fullName: true } },
          },
        },
      },
    });

    return sendSuccess(
      res,
      submission,
      "Milestone detail retrieved successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/milestones/supervisor-view
 * Supervisor only — all submitted milestones from assigned projects.
 * Used by the supervisor milestone review page.
 */
const getSupervisorMilestones = async (req, res, next) => {
  try {
    const submissions = await prisma.milestoneSubmission.findMany({
      where: {
        project: { supervisorId: req.user.userId },
      },
      include: {
        milestoneTemplate: { select: { id: true, name: true, dueDate: true } },
        project: { select: { id: true, title: true } },
        submitter: { select: { id: true, fullName: true } },
        feedback: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            supervisor: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return sendSuccess(
      res,
      submissions,
      "Supervisor milestone submissions retrieved successfully",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listTemplates,
  createTemplate,
  updateTemplate,
  getStudentProject,
  getProjectMilestones,
  submitMilestone,
  getMilestoneDetail,
  getSupervisorMilestones,
};
