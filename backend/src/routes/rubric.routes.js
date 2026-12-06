const express = require("express");
const {
  listRubrics,
  createRubric,
  getActiveRubric,
  getRubricById,
  addCriterion,
  activateRubric,
} = require("../controllers/rubric.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const {
  createRubricValidator,
  createCriterionValidator,
} = require("../validators/rubric.validator");

const router = express.Router();

// ============================================================
// RUBRIC ROUTES
// All routes require authentication.
// Most require admin role.
// ============================================================

/**
 * GET /api/rubrics
 * Admin only — list all rubrics.
 */
router.get("/", authenticate, authorize("admin"), listRubrics);

/**
 * POST /api/rubrics
 * Admin only — create a new rubric.
 */
router.post(
  "/",
  authenticate,
  authorize("admin"),
  createRubricValidator,
  createRubric,
);

/**
 * GET /api/rubrics/active
 * Admin and evaluator — get the currently active rubric with criteria.
 *
 * IMPORTANT: This must be defined BEFORE /:id to prevent Express
 * from treating the string "active" as a dynamic :id parameter.
 */
router.get(
  "/active",
  authenticate,
  authorize("admin", "evaluator"),
  getActiveRubric,
);

/**
 * GET /api/rubrics/:id
 * Admin only — get a specific rubric with its criteria.
 */
router.get("/:id", authenticate, authorize("admin"), getRubricById);

/**
 * POST /api/rubrics/:id/criteria
 * Admin only — add a criterion to a rubric.
 */
router.post(
  "/:id/criteria",
  authenticate,
  authorize("admin"),
  createCriterionValidator,
  addCriterion,
);

/**
 * PATCH /api/rubrics/:id/activate
 * Admin only — activate this rubric (deactivates all others).
 */
router.patch("/:id/activate", authenticate, authorize("admin"), activateRubric);

module.exports = router;
