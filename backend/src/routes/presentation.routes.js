const express = require("express");
const {
  listPresentations,
  createPresentation,
  updatePresentation,
  publishPresentation,
  cancelPresentation,
  getPresentationById,
  getPublishedSchedules,
  getMySchedule,
} = require("../controllers/presentation.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const {
  createPresentationValidator,
  updatePresentationValidator,
} = require("../validators/presentation.validator");

const router = express.Router();

// ============================================================
// STATIC ROUTES — must be declared BEFORE /:id routes
// ============================================================

/**
 * GET /api/presentations/my-schedule
 * Student, Supervisor — view published schedules for own/assigned projects.
 */
router.get(
  "/my-schedule",
  authenticate,
  authorize("student", "supervisor"),
  getMySchedule,
);

/**
 * GET /api/presentations/published
 * All authenticated users — view all published schedules.
 * Primarily for evaluators; also useful for supervisors and students.
 */
router.get("/published", authenticate, getPublishedSchedules);

// ============================================================
// COLLECTION ROUTES
// ============================================================

/**
 * GET /api/presentations
 * Admin only — list ALL schedules (draft, published, cancelled).
 */
router.get("/", authenticate, authorize("admin"), listPresentations);

/**
 * POST /api/presentations
 * Admin only — create a new presentation schedule (saved as draft).
 */
router.post(
  "/",
  authenticate,
  authorize("admin"),
  createPresentationValidator,
  createPresentation,
);

// ============================================================
// DYNAMIC ROUTES — always declared AFTER static routes
// ============================================================

/**
 * GET /api/presentations/:id
 * Authenticated — admin sees any status; others see published only.
 */
router.get("/:id", authenticate, getPresentationById);

/**
 * PUT /api/presentations/:id
 * Admin only — update a draft schedule.
 */
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  updatePresentationValidator,
  updatePresentation,
);

/**
 * PATCH /api/presentations/:id/publish
 * Admin only — publish a draft schedule.
 */
router.patch(
  "/:id/publish",
  authenticate,
  authorize("admin"),
  publishPresentation,
);

/**
 * PATCH /api/presentations/:id/cancel
 * Admin only — cancel a draft or published schedule (soft delete).
 */
router.patch(
  "/:id/cancel",
  authenticate,
  authorize("admin"),
  cancelPresentation,
);

module.exports = router;
