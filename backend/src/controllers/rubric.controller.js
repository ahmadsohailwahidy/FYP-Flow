const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");

// ─────────────────────────────────────────────────────────────
// RUBRIC CONTROLLERS
// All functions in this file are admin-only.
// Role enforcement is applied at the route level via authorize("admin").
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/rubrics
 * Admin only — list all rubrics ordered by creation date (newest first).
 * Includes criterion count for each rubric.
 */
const listRubrics = async (req, res, next) => {
  try {
    const rubrics = await prisma.rubric.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        creator: {
          select: { id: true, fullName: true, email: true },
        },
        _count: {
          select: { criteria: true, evaluations: true },
        },
      },
    });

    return sendSuccess(res, rubrics, "Rubrics retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/rubrics
 * Admin only — create a new rubric.
 * Body: { name, description? }
 * New rubrics are inactive by default.
 */
const createRubric = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const rubric = await prisma.rubric.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        isActive: false, // always starts as inactive
        createdBy: req.user.userId,
      },
      include: {
        creator: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    return sendSuccess(res, rubric, "Rubric created successfully.", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/rubrics/active
 * Admin and evaluator — get the currently active rubric with all its criteria.
 * Returns 404 if no rubric is active.
 *
 * IMPORTANT: This static route must be defined BEFORE GET /api/rubrics/:id
 * in the router so Express does not match "active" as a numeric :id.
 */
const getActiveRubric = async (req, res, next) => {
  try {
    const rubric = await prisma.rubric.findFirst({
      where: { isActive: true },
      include: {
        criteria: {
          orderBy: { orderIndex: "asc" },
        },
        creator: {
          select: { id: true, fullName: true, email: true },
        },
        _count: {
          select: { evaluations: true },
        },
      },
    });

    if (!rubric) {
      return sendError(
        res,
        "No active rubric found. Please ask an administrator to activate a rubric.",
        404,
      );
    }

    return sendSuccess(res, rubric, "Active rubric retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/rubrics/:id
 * Admin only — get a single rubric with all its criteria.
 */
const getRubricById = async (req, res, next) => {
  try {
    const rubricId = parseInt(req.params.id, 10);
    if (isNaN(rubricId) || rubricId <= 0) {
      return sendError(res, "Invalid rubric ID.", 400);
    }

    const rubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
      include: {
        criteria: {
          orderBy: { orderIndex: "asc" },
        },
        creator: {
          select: { id: true, fullName: true, email: true },
        },
        _count: {
          select: { evaluations: true },
        },
      },
    });

    if (!rubric) {
      return sendError(res, "Rubric not found.", 404);
    }

    return sendSuccess(res, rubric, "Rubric retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/rubrics/:id/criteria
 * Admin only — add a criterion to an existing rubric.
 * Body: { criterion_name, description?, max_score, weight?, order_index }
 */
const addCriterion = async (req, res, next) => {
  try {
    const rubricId = parseInt(req.params.id, 10);
    if (isNaN(rubricId) || rubricId <= 0) {
      return sendError(res, "Invalid rubric ID.", 400);
    }

    // Verify rubric exists
    const rubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
      select: { id: true, name: true, isActive: true },
    });

    if (!rubric) {
      return sendError(res, "Rubric not found.", 404);
    }

    const { criterion_name, description, max_score, weight, order_index } =
      req.body;

    const criterion = await prisma.rubricCriterion.create({
      data: {
        rubricId,
        criterionName: criterion_name.trim(),
        description: description?.trim() || null,
        maxScore: parseFloat(max_score),
        weight: weight !== undefined ? parseFloat(weight) : 1.0,
        orderIndex: parseInt(order_index, 10),
      },
    });

    return sendSuccess(
      res,
      criterion,
      "Rubric criterion added successfully.",
      201,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/rubrics/:id/activate
 * Admin only — activate a rubric and deactivate all others.
 *
 * Business rule: Only one rubric can be active at any time.
 * Uses a Prisma transaction to:
 *   1. Set ALL rubrics to isActive = false
 *   2. Set the target rubric to isActive = true
 *
 * This ensures atomicity — no partial state where two rubrics
 * are active simultaneously even under concurrent requests.
 */
const activateRubric = async (req, res, next) => {
  try {
    const rubricId = parseInt(req.params.id, 10);
    if (isNaN(rubricId) || rubricId <= 0) {
      return sendError(res, "Invalid rubric ID.", 400);
    }

    // Verify rubric exists and has at least one criterion
    const rubric = await prisma.rubric.findUnique({
      where: { id: rubricId },
      include: {
        _count: { select: { criteria: true } },
      },
    });

    if (!rubric) {
      return sendError(res, "Rubric not found.", 404);
    }

    if (rubric._count.criteria === 0) {
      return sendError(
        res,
        "Cannot activate a rubric with no criteria. Please add at least one criterion before activating.",
        400,
      );
    }

    // Transaction: deactivate all, then activate the target
    const [, activated] = await prisma.$transaction([
      // Step 1 — deactivate all rubrics
      prisma.rubric.updateMany({
        data: { isActive: false },
      }),
      // Step 2 — activate the selected rubric
      prisma.rubric.update({
        where: { id: rubricId },
        data: { isActive: true },
        include: {
          criteria: { orderBy: { orderIndex: "asc" } },
          creator: {
            select: { id: true, fullName: true, email: true },
          },
          _count: { select: { evaluations: true } },
        },
      }),
    ]);

    return sendSuccess(
      res,
      activated,
      `Rubric "${activated.name}" is now the active rubric.`,
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listRubrics,
  createRubric,
  getActiveRubric,
  getRubricById,
  addCriterion,
  activateRubric,
};
