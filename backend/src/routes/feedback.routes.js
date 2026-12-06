const express = require("express");
const {
  postFeedback,
  getFeedback,
} = require("../controllers/feedback.controller");
const {
  getSupervisorMilestones,
} = require("../controllers/milestone.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const { feedbackValidator } = require("../validators/milestone.validator");

const router = express.Router();

// ── IMPORTANT: static routes must come before parameterized ones ──

// GET /api/milestones/supervisor-view
router.get(
  "/supervisor-view",
  authenticate,
  authorize("supervisor"),
  getSupervisorMilestones,
);

// POST /api/milestones/:submissionId/feedback
router.post(
  "/:submissionId/feedback",
  authenticate,
  authorize("supervisor"),
  feedbackValidator,
  postFeedback,
);

// GET /api/milestones/:submissionId/feedback
router.get(
  "/:submissionId/feedback",
  authenticate,
  authorize("student", "supervisor", "admin"),
  getFeedback,
);

module.exports = router;
