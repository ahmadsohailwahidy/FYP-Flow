const prisma = require("../config/prisma");
const { sendSuccess, sendError } = require("../utils/response.utils");

// ─────────────────────────────────────────────────────────────
// EVALUATION CONTROLLERS
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/projects/:id/evaluations
 * Admin only — assign an evaluator to a project.
 *
 * Business rules:
 *   1. Project must exist.
 *   2. An active rubric must exist in the system.
 *   3. evaluator_id must refer to an active user with role "evaluator".
 *   4. The same evaluator cannot be assigned to the same project twice.
 *      (enforced by @@unique([projectId, evaluatorId]) and caught by Prisma P2002)
 *
 * The evaluation is created with status "pending" and linked to the
 * currently active rubric automatically.
 */
const assignEvaluator = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project ID.", 400);
    }

    const { evaluator_id } = req.body;
    const evaluatorId = parseInt(evaluator_id, 10);

    // ── Verify project exists ────────────────────────────────────────────
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, title: true },
    });
    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    // ── Verify active rubric exists ──────────────────────────────────────
    const activeRubric = await prisma.rubric.findFirst({
      where: { isActive: true },
      select: { id: true, name: true },
    });
    if (!activeRubric) {
      return sendError(
        res,
        "No active rubric found. Please activate a rubric before assigning evaluators.",
        400,
      );
    }

    // ── Verify evaluator user ────────────────────────────────────────────
    const evaluator = await prisma.user.findUnique({
      where: { id: evaluatorId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (!evaluator) {
      return sendError(res, "The selected user was not found.", 404);
    }

    if (evaluator.role !== "evaluator") {
      return sendError(
        res,
        `The selected user has the role '${evaluator.role}'. Only users with the 'evaluator' role can be assigned to evaluate projects.`,
        400,
      );
    }

    if (evaluator.status !== "active") {
      return sendError(
        res,
        "The selected evaluator account is inactive. Only active evaluators can be assigned.",
        400,
      );
    }

    // ── Create evaluation record ─────────────────────────────────────────
    // The @@unique([projectId, evaluatorId]) constraint will throw P2002
    // if this combination already exists — caught by the global error handler.
    const evaluation = await prisma.evaluation.create({
      data: {
        projectId,
        evaluatorId,
        rubricId: activeRubric.id,
        status: "pending",
      },
      include: {
        project: { select: { id: true, title: true } },
        evaluator: {
          select: { id: true, fullName: true, email: true },
        },
        rubric: { select: { id: true, name: true } },
      },
    });

    return sendSuccess(
      res,
      evaluation,
      `Evaluator "${evaluator.fullName}" has been assigned to project "${project.title}" using rubric "${activeRubric.name}".`,
      201,
    );
  } catch (err) {
    // P2002 = unique constraint violation (duplicate assignment)
    if (err.code === "P2002") {
      return sendError(
        res,
        "This evaluator has already been assigned to this project.",
        409,
      );
    }
    next(err);
  }
};

/**
 * GET /api/projects/:id/evaluations
 * Admin — view all evaluations assigned to a specific project.
 * Includes evaluator, rubric, and score count.
 */
const getProjectEvaluations = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (isNaN(projectId) || projectId <= 0) {
      return sendError(res, "Invalid project ID.", 400);
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, title: true },
    });
    if (!project) {
      return sendError(res, "Project not found.", 404);
    }

    const evaluations = await prisma.evaluation.findMany({
      where: { projectId },
      include: {
        evaluator: {
          select: { id: true, fullName: true, email: true },
        },
        rubric: {
          select: { id: true, name: true },
        },
        _count: {
          select: { scores: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sendSuccess(
      res,
      evaluations,
      "Project evaluations retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/evaluations
 * Evaluator — see only their own assigned evaluations.
 * Admin — see all evaluations in the system.
 */
const listEvaluations = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    // Evaluators only see their own; admin sees everything
    const where = role === "evaluator" ? { evaluatorId: userId } : {};

    const evaluations = await prisma.evaluation.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            title: true,
            category: true,
            status: true,
            creator: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        evaluator: {
          select: { id: true, fullName: true, email: true },
        },
        rubric: {
          select: { id: true, name: true },
        },
        _count: {
          select: { scores: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sendSuccess(res, evaluations, "Evaluations retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/evaluations/:id
 * Evaluator — can only view their own evaluation.
 * Admin — can view any evaluation.
 *
 * Returns full detail including all criteria from the rubric
 * and existing scores so the frontend can pre-fill the form.
 */
const getEvaluationById = async (req, res, next) => {
  try {
    const evaluationId = parseInt(req.params.id, 10);
    if (isNaN(evaluationId) || evaluationId <= 0) {
      return sendError(res, "Invalid evaluation ID.", 400);
    }

    const evaluation = await prisma.evaluation.findUnique({
      where: { id: evaluationId },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            abstract: true,
            category: true,
            status: true,
            creator: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        evaluator: {
          select: { id: true, fullName: true, email: true },
        },
        rubric: {
          include: {
            criteria: {
              orderBy: { orderIndex: "asc" },
            },
          },
        },
        scores: {
          include: {
            rubricCriterion: true,
          },
        },
      },
    });

    if (!evaluation) {
      return sendError(res, "Evaluation not found.", 404);
    }

    // Evaluator can only access their own evaluation
    if (
      req.user.role === "evaluator" &&
      evaluation.evaluatorId !== req.user.userId
    ) {
      return sendError(
        res,
        "You are not authorized to view this evaluation.",
        403,
      );
    }

    return sendSuccess(res, evaluation, "Evaluation retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/evaluations/:id/scores
 * Evaluator only — save or update scores for an evaluation.
 * This can be called multiple times before final submission (draft saving).
 *
 * Body: {
 *   scores: [{ rubric_criterion_id, score, comments? }, ...],
 *   remarks?: string   — optional top-level evaluator remarks
 * }
 *
 * Business rules:
 *   1. Evaluator can only modify their own evaluation.
 *   2. Submitted evaluations cannot be modified.
 *   3. Each score must be >= 0 and <= rubricCriterion.maxScore.
 *   4. Each criterion must belong to the rubric used in this evaluation.
 *   5. Uses upsert so the evaluator can call this multiple times.
 */
const saveScores = async (req, res, next) => {
  try {
    const evaluationId = parseInt(req.params.id, 10);
    if (isNaN(evaluationId) || evaluationId <= 0) {
      return sendError(res, "Invalid evaluation ID.", 400);
    }

    const { scores, remarks } = req.body;

    // ── Fetch evaluation with rubric criteria ────────────────────────────
    const evaluation = await prisma.evaluation.findUnique({
      where: { id: evaluationId },
      include: {
        rubric: {
          include: { criteria: true },
        },
      },
    });

    if (!evaluation) {
      return sendError(res, "Evaluation not found.", 404);
    }

    // ── Ownership check ──────────────────────────────────────────────────
    if (evaluation.evaluatorId !== req.user.userId) {
      return sendError(
        res,
        "You are not authorized to modify this evaluation.",
        403,
      );
    }

    // ── Submission lock ──────────────────────────────────────────────────
    if (evaluation.status === "submitted") {
      return sendError(
        res,
        "This evaluation has already been submitted and cannot be modified.",
        400,
      );
    }

    // ── Build a lookup map of valid criterion IDs for this rubric ────────
    const criteriaMap = {};
    for (const criterion of evaluation.rubric.criteria) {
      criteriaMap[criterion.id] = criterion;
    }

    // ── Validate each score entry ────────────────────────────────────────
    const validationErrors = [];
    for (let i = 0; i < scores.length; i++) {
      const entry = scores[i];
      const criterionId = parseInt(entry.rubric_criterion_id, 10);
      const criterion = criteriaMap[criterionId];

      if (!criterion) {
        validationErrors.push({
          field: `scores[${i}].rubric_criterion_id`,
          message: `Criterion ID ${criterionId} does not belong to rubric "${evaluation.rubric.name}".`,
        });
        continue;
      }

      const score = parseFloat(entry.score);
      const maxScore = parseFloat(criterion.maxScore);

      if (score < 0) {
        validationErrors.push({
          field: `scores[${i}].score`,
          message: `Score for "${criterion.criterionName}" must be 0 or greater.`,
        });
      }

      if (score > maxScore) {
        validationErrors.push({
          field: `scores[${i}].score`,
          message: `Score for "${criterion.criterionName}" exceeds the maximum allowed score of ${maxScore}.`,
        });
      }
    }

    if (validationErrors.length > 0) {
      return sendError(
        res,
        "One or more scores are invalid.",
        400,
        validationErrors,
      );
    }

    // ── Upsert all score entries in a transaction ────────────────────────
    // Using $transaction ensures all upserts succeed or none do.
    const upsertOperations = scores.map((entry) => {
      const criterionId = parseInt(entry.rubric_criterion_id, 10);
      return prisma.evaluationScore.upsert({
        where: {
          evaluationId_rubricCriterionId: {
            evaluationId,
            rubricCriterionId: criterionId,
          },
        },
        update: {
          score: parseFloat(entry.score),
          comments: entry.comments?.trim() || null,
        },
        create: {
          evaluationId,
          rubricCriterionId: criterionId,
          score: parseFloat(entry.score),
          comments: entry.comments?.trim() || null,
        },
      });
    });

    // Update remarks on the evaluation record at the same time
    const updateEvaluation = prisma.evaluation.update({
      where: { id: evaluationId },
      data: {
        remarks:
          remarks !== undefined ? remarks?.trim() || null : evaluation.remarks,
      },
    });

    await prisma.$transaction([...upsertOperations, updateEvaluation]);

    // ── Return updated evaluation with all scores ────────────────────────
    const updated = await prisma.evaluation.findUnique({
      where: { id: evaluationId },
      include: {
        rubric: {
          include: { criteria: { orderBy: { orderIndex: "asc" } } },
        },
        scores: {
          include: { rubricCriterion: true },
        },
      },
    });

    return sendSuccess(res, updated, "Scores saved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/evaluations/:id/submit
 * Evaluator only — submit the evaluation as final.
 *
 * Business rules:
 *   1. Evaluator can only submit their own evaluation.
 *   2. Already submitted evaluations cannot be submitted again.
 *   3. Every criterion in the rubric must have a score entry.
 *   4. totalScore = SUM(score * weight) across all criteria.
 *   5. Status is updated to "submitted", submittedAt is set to now.
 *   6. After submission, the evaluation is read-only (enforced in saveScores).
 */
const submitEvaluation = async (req, res, next) => {
  try {
    const evaluationId = parseInt(req.params.id, 10);
    if (isNaN(evaluationId) || evaluationId <= 0) {
      return sendError(res, "Invalid evaluation ID.", 400);
    }

    // ── Fetch evaluation with rubric criteria and existing scores ────────
    const evaluation = await prisma.evaluation.findUnique({
      where: { id: evaluationId },
      include: {
        rubric: {
          include: {
            criteria: { orderBy: { orderIndex: "asc" } },
          },
        },
        scores: true,
      },
    });

    if (!evaluation) {
      return sendError(res, "Evaluation not found.", 404);
    }

    // ── Ownership check ──────────────────────────────────────────────────
    if (evaluation.evaluatorId !== req.user.userId) {
      return sendError(
        res,
        "You are not authorized to submit this evaluation.",
        403,
      );
    }

    // ── Already submitted check ──────────────────────────────────────────
    if (evaluation.status === "submitted") {
      return sendError(res, "This evaluation has already been submitted.", 400);
    }

    // ── Verify all criteria have scores ──────────────────────────────────
    const rubricCriteriaIds = new Set(
      evaluation.rubric.criteria.map((c) => c.id),
    );
    const scoredCriteriaIds = new Set(
      evaluation.scores.map((s) => s.rubricCriterionId),
    );

    const missingCriteria = evaluation.rubric.criteria.filter(
      (c) => !scoredCriteriaIds.has(c.id),
    );

    if (missingCriteria.length > 0) {
      const missingNames = missingCriteria
        .map((c) => `"${c.criterionName}"`)
        .join(", ");
      return sendError(
        res,
        `Cannot submit. The following criteria are missing scores: ${missingNames}. Please score all criteria before submitting.`,
        400,
      );
    }

    // ── Calculate totalScore = SUM(score * weight) ───────────────────────
    // Build a map of criterionId → criterion for fast weight lookup
    const criterionWeightMap = {};
    for (const criterion of evaluation.rubric.criteria) {
      criterionWeightMap[criterion.id] = parseFloat(criterion.weight);
    }

    let totalScore = 0;
    for (const scoreEntry of evaluation.scores) {
      const weight = criterionWeightMap[scoreEntry.rubricCriterionId] ?? 1;
      totalScore += parseFloat(scoreEntry.score) * weight;
    }

    // Round to 2 decimal places to match Decimal(6,2) in the schema
    totalScore = Math.round(totalScore * 100) / 100;

    // ── Update evaluation to submitted ───────────────────────────────────
    const submitted = await prisma.evaluation.update({
      where: { id: evaluationId },
      data: {
        status: "submitted",
        totalScore,
        submittedAt: new Date(),
      },
      include: {
        project: {
          select: { id: true, title: true },
        },
        evaluator: {
          select: { id: true, fullName: true, email: true },
        },
        rubric: {
          select: { id: true, name: true },
        },
        scores: {
          include: {
            rubricCriterion: true,
          },
        },
      },
    });

    return sendSuccess(
      res,
      submitted,
      `Evaluation submitted successfully. Total score: ${totalScore}.`,
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  assignEvaluator,
  getProjectEvaluations,
  listEvaluations,
  getEvaluationById,
  saveScores,
  submitEvaluation,
};
