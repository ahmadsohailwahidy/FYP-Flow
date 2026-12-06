const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");

// ─────────────────────────────────────────────────────────────
// SHARED INCLUDE CONFIG
// Reused across all controller functions to ensure consistent
// data shape returned to the frontend.
// ─────────────────────────────────────────────────────────────
const presentationInclude = {
  project: {
    select: {
      id: true,
      title: true,
      category: true,
      status: true,
      creator: {
        select: { id: true, fullName: true, email: true },
      },
      supervisor: {
        select: { id: true, fullName: true, email: true },
      },
    },
  },
  creator: {
    select: { id: true, fullName: true, email: true },
  },
};

// ─────────────────────────────────────────────────────────────
// ADMIN CONTROLLERS
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/presentations
 * Admin only — list ALL schedules regardless of status.
 * Returns: draft + published + cancelled, ordered by scheduled date.
 */
const listPresentations = async (req, res, next) => {
  try {
    const schedules = await prisma.presentationSchedule.findMany({
      include: presentationInclude,
      orderBy: { scheduledDate: "asc" },
    });

    return sendSuccess(
      res,
      schedules,
      "Presentation schedules retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/presentations
 * Admin only — create a new presentation schedule as draft.
 *
 * Business rules:
 *   1. Project must exist.
 *   2. A project can have only ONE schedule (unique constraint on projectId).
 *      Prisma will throw P2002 if a duplicate is attempted.
 *   3. New schedules always start as "draft".
 *   4. createdBy is set from the authenticated admin's userId.
 */
const createPresentation = async (req, res, next) => {
  try {
    const { project_id, scheduled_date, time_slot, venue, panel_info } =
      req.body;

    const projectId = parseInt(project_id, 10);

    // ── Verify project exists ────────────────────────────────────────────
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, title: true },
    });

    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    // ── Check for existing schedule (guard before hitting unique constraint) ─
    const existing = await prisma.presentationSchedule.findUnique({
      where: { projectId },
    });

    if (existing) {
      return sendError(
        res,
        `A presentation schedule already exists for "${project.title}". Update the existing schedule instead of creating a new one.`,
        409,
      );
    }

    // ── Create schedule as draft ─────────────────────────────────────────
    const schedule = await prisma.presentationSchedule.create({
      data: {
        projectId,
        scheduledDate: new Date(scheduled_date),
        timeSlot: time_slot.trim(),
        venue: venue.trim(),
        panelInfo: panel_info?.trim() || null,
        status: "draft",
        createdBy: req.user.userId,
      },
      include: presentationInclude,
    });

    return sendSuccess(
      res,
      schedule,
      `Presentation schedule for "${project.title}" saved as draft.`,
      201,
    );
  } catch (err) {
    // Fallback: Prisma unique constraint violation (duplicate project schedule)
    if (err.code === "P2002") {
      return sendError(
        res,
        "A presentation schedule already exists for this project.",
        409,
      );
    }
    next(err);
  }
};

/**
 * PUT /api/presentations/:id
 * Admin only — update an existing DRAFT schedule.
 *
 * Business rules:
 *   - Only "draft" schedules can be updated.
 *   - Published and cancelled schedules cannot be updated.
 *   - Only provided fields are updated (partial update).
 */
const updatePresentation = async (req, res, next) => {
  try {
    const scheduleId = parseInt(req.params.id, 10);
    if (isNaN(scheduleId) || scheduleId <= 0) {
      return sendError(res, "Invalid schedule ID.", 400);
    }

    const schedule = await prisma.presentationSchedule.findUnique({
      where: { id: scheduleId },
    });

    if (!schedule) {
      return sendError(res, "Presentation schedule not found.", 404);
    }

    // Only draft schedules can be updated
    if (schedule.status !== "draft") {
      return sendError(
        res,
        `Cannot update a schedule with status '${schedule.status}'. Only draft schedules can be modified.`,
        400,
      );
    }

    const { scheduled_date, time_slot, venue, panel_info } = req.body;

    const updated = await prisma.presentationSchedule.update({
      where: { id: scheduleId },
      data: {
        ...(scheduled_date && { scheduledDate: new Date(scheduled_date) }),
        ...(time_slot && { timeSlot: time_slot.trim() }),
        ...(venue && { venue: venue.trim() }),
        // Allow clearing panel_info by sending null or empty string
        ...(panel_info !== undefined && {
          panelInfo: panel_info?.trim() || null,
        }),
      },
      include: presentationInclude,
    });

    return sendSuccess(
      res,
      updated,
      "Presentation schedule updated successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/presentations/:id/publish
 * Admin only — transition a draft schedule to published.
 *
 * Once published, the schedule becomes visible to students,
 * supervisors, and evaluators.
 */
const publishPresentation = async (req, res, next) => {
  try {
    const scheduleId = parseInt(req.params.id, 10);
    if (isNaN(scheduleId) || scheduleId <= 0) {
      return sendError(res, "Invalid schedule ID.", 400);
    }

    const schedule = await prisma.presentationSchedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, status: true, project: { select: { title: true } } },
    });

    if (!schedule) {
      return sendError(res, "Presentation schedule not found.", 404);
    }

    if (schedule.status !== "draft") {
      return sendError(
        res,
        `Cannot publish a schedule with status '${schedule.status}'. Only draft schedules can be published.`,
        400,
      );
    }

    const updated = await prisma.presentationSchedule.update({
      where: { id: scheduleId },
      data: { status: "published" },
      include: presentationInclude,
    });

    return sendSuccess(
      res,
      updated,
      `Presentation schedule published successfully. Students, supervisors, and evaluators can now view this schedule.`,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/presentations/:id/cancel
 * Admin only — cancel a schedule (soft delete — record is retained).
 *
 * Business rules:
 *   - Both draft and published schedules can be cancelled.
 *   - Already cancelled schedules cannot be cancelled again.
 *   - Records are NEVER permanently deleted.
 */
const cancelPresentation = async (req, res, next) => {
  try {
    const scheduleId = parseInt(req.params.id, 10);
    if (isNaN(scheduleId) || scheduleId <= 0) {
      return sendError(res, "Invalid schedule ID.", 400);
    }

    const schedule = await prisma.presentationSchedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, status: true },
    });

    if (!schedule) {
      return sendError(res, "Presentation schedule not found.", 404);
    }

    if (schedule.status === "cancelled") {
      return sendError(res, "This schedule is already cancelled.", 400);
    }

    const updated = await prisma.presentationSchedule.update({
      where: { id: scheduleId },
      data: { status: "cancelled" },
      include: presentationInclude,
    });

    return sendSuccess(
      res,
      updated,
      "Presentation schedule cancelled. The record has been retained for reference.",
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────
// SHARED READ CONTROLLERS
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/presentations/:id
 * Authenticated — get a single schedule by ID.
 *
 * Access control:
 *   - Admin: can view any schedule (draft, published, cancelled).
 *   - Others: can only view published schedules.
 */
const getPresentationById = async (req, res, next) => {
  try {
    const scheduleId = parseInt(req.params.id, 10);
    if (isNaN(scheduleId) || scheduleId <= 0) {
      return sendError(res, "Invalid schedule ID.", 400);
    }

    const schedule = await prisma.presentationSchedule.findUnique({
      where: { id: scheduleId },
      include: presentationInclude,
    });

    if (!schedule) {
      return sendError(res, "Presentation schedule not found.", 404);
    }

    // Non-admin users can only view published schedules
    if (req.user.role !== "admin" && schedule.status !== "published") {
      return sendError(res, "Presentation schedule not found.", 404);
    }

    return sendSuccess(
      res,
      schedule,
      "Presentation schedule retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/presentations/published
 * All authenticated users — list all published schedules.
 * Used primarily by evaluators, but also accessible to other roles.
 */
const getPublishedSchedules = async (req, res, next) => {
  try {
    const schedules = await prisma.presentationSchedule.findMany({
      where: { status: "published" },
      include: presentationInclude,
      orderBy: { scheduledDate: "asc" },
    });

    return sendSuccess(
      res,
      schedules,
      "Published presentation schedules retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/presentations/my-schedule
 * Student: published schedules for their own projects.
 * Supervisor: published schedules for their assigned projects.
 *
 * Draft schedules are NOT shown even if the project belongs to the user.
 * Only published schedules are returned.
 */
const getMySchedule = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    let projectIds = [];

    if (role === "student") {
      // Find all projects the student created or is a member of
      const projects = await prisma.project.findMany({
        where: {
          OR: [{ createdBy: userId }, { members: { some: { userId } } }],
        },
        select: { id: true },
      });
      projectIds = projects.map((p) => p.id);
    } else if (role === "supervisor") {
      // Find all projects where this user is the assigned supervisor
      const projects = await prisma.project.findMany({
        where: { supervisorId: userId },
        select: { id: true },
      });
      projectIds = projects.map((p) => p.id);
    } else {
      return sendError(
        res,
        "This endpoint is only available to students and supervisors.",
        403,
      );
    }

    if (projectIds.length === 0) {
      return sendSuccess(
        res,
        [],
        "No projects found. No presentation schedules to display.",
      );
    }

    // Return only PUBLISHED schedules for the found projects
    const schedules = await prisma.presentationSchedule.findMany({
      where: {
        projectId: { in: projectIds },
        status: "published",
      },
      include: presentationInclude,
      orderBy: { scheduledDate: "asc" },
    });

    return sendSuccess(
      res,
      schedules,
      "Your presentation schedules retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/projects/:id/presentation
 * Get the presentation schedule for a specific project.
 *
 * Access control:
 *   - Admin: any schedule status.
 *   - Supervisor: must be assigned supervisor; published schedules only.
 *   - Student: must belong to the project; published schedules only.
 *   - Evaluator: published schedules only (no project-level ownership check).
 */
const getProjectPresentation = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project ID.", 400);
    }

    const { userId, role } = req.user;

    // ── Verify project exists and check ownership ────────────────────────
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { members: { select: { userId: true } } },
    });

    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    // Role-based ownership checks
    if (role === "student") {
      const isMember =
        project.createdBy === userId ||
        project.members.some((m) => m.userId === userId);
      if (!isMember) {
        return sendError(res, "You do not have access to this project.", 403);
      }
    } else if (role === "supervisor") {
      if (project.supervisorId !== userId) {
        return sendError(
          res,
          "You are not the assigned supervisor for this project.",
          403,
        );
      }
    }
    // Admin: no project-level ownership restriction
    // Evaluator: no project-level ownership restriction (they see published)

    // ── Fetch schedule ───────────────────────────────────────────────────
    const schedule = await prisma.presentationSchedule.findUnique({
      where: { projectId },
      include: presentationInclude,
    });

    // Non-admin: only return published schedules
    if (schedule && role !== "admin" && schedule.status !== "published") {
      return sendSuccess(
        res,
        null,
        "No published presentation schedule found for this project.",
      );
    }

    return sendSuccess(
      res,
      schedule,
      schedule
        ? "Project presentation schedule retrieved successfully."
        : "No presentation schedule found for this project.",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPresentations,
  createPresentation,
  updatePresentation,
  publishPresentation,
  cancelPresentation,
  getPresentationById,
  getPublishedSchedules,
  getMySchedule,
  getProjectPresentation,
};

