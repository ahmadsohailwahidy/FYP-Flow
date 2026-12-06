const express = require("express");
const {
  listEvaluations,
  getEvaluationById,
  saveScores,
  submitEvaluation,
} = require("../controllers/evaluation.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const { submitScoresValidator } = require("../validators/evaluation.validator");

const router = express.Router();

// ============================================================
// EVALUATION ROUTES
// All routes require authentication.
// ============================================================

/**
 * GET /api/evaluations
 * Evaluator — see own evaluations.
 * Admin — see all evaluations.
 */
router.get("/", authenticate, authorize("evaluator", "admin"), listEvaluations);

/**
 * GET /api/evaluations/:id
 * Evaluator — own evaluation only.
 * Admin — any evaluation.
 */
router.get(
  "/:id",
  authenticate,
  authorize("evaluator", "admin"),
  getEvaluationById,
);

/**
 * PUT /api/evaluations/:id/scores
 * Evaluator only — save/update scores (draft mode, can be called multiple times).
 */
router.put(
  "/:id/scores",
  authenticate,
  authorize("evaluator"),
  submitScoresValidator,
  saveScores,
);

/**
 * POST /api/evaluations/:id/submit
 * Evaluator only — finalise and lock the evaluation.
 */
router.post(
  "/:id/submit",
  authenticate,
  authorize("evaluator"),
  submitEvaluation,
);

module.exports = router;
