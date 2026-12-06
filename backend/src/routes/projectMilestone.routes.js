const express = require("express");

const {
  assignEvaluator,
  getProjectEvaluations,
} = require("../controllers/evaluation.controller");

const {
  getProjectPresentation,
} = require("../controllers/presentation.controller");

const {
  assignEvaluatorValidator,
} = require("../validators/evaluation.validator");

const {
  getProjectMilestones,
  submitMilestone,
  getMilestoneDetail,
} = require("../controllers/milestone.controller");

const {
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
} = require("../controllers/project.controller");

const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");

const uploadMiddleware = require("../middleware/upload.middleware");

const milestoneUpload =
  uploadMiddleware.milestoneUploadMiddleware ||
  uploadMiddleware.handleMilestoneUpload;

const proposalUpload =
  uploadMiddleware.proposalUploadMiddleware ||
  uploadMiddleware.handleProposalUpload;

const router = express.Router();

// ============================================================
// STUDENT MY PROJECT ROUTES
// Static routes must come before dynamic /:id routes
// ============================================================

router.get("/my", authenticate, authorize("student"), getMyProject);

router.post(
  "/my",
  authenticate,
  authorize("student"),
  proposalUpload,
  createMyProject,
);

router.patch("/my/:id", authenticate, authorize("student"), updateMyProject);

router.patch(
  "/my/:id/cancel",
  authenticate,
  authorize("student"),
  cancelMyProject,
);

// ============================================================
// SUPERVISOR PROPOSALS / STUDENTS ROUTES
// Static routes must come before dynamic /:id routes
// ============================================================

router.get(
  "/supervisor/proposals",
  authenticate,
  authorize("supervisor"),
  getSupervisorProposals,
);

router.get(
  "/supervisor/students",
  authenticate,
  authorize("supervisor"),
  getSupervisorStudents,
);
// ============================================================
// PROJECT READ ROUTES
// ============================================================

router.get("/supervised", authenticate, authorize("supervisor"), getProjects);

router.get("/", authenticate, authorize("admin", "supervisor"), getProjects);

router.patch(
  "/:id/publish",
  authenticate,
  authorize("admin"),
  publishProjectToPortal,
);

router.patch(
  "/:id/unpublish",
  authenticate,
  authorize("admin"),
  unpublishProjectFromPortal,
);

// ============================================================
// PROPOSAL SUBMISSION / RESUBMISSION
// ============================================================

router.patch(
  "/:id/proposals/:proposalId/review",
  authenticate,
  authorize("supervisor"),
  reviewProjectProposal,
);

router.post(
  "/:id/proposals",
  authenticate,
  authorize("student"),
  proposalUpload,
  submitProjectProposal,
);

// ============================================================
// PHASE 4 MILESTONE ROUTES
// ============================================================

router.get(
  "/:id/milestones",
  authenticate,
  authorize("student", "supervisor", "admin"),
  getProjectMilestones,
);

router.post(
  "/:id/milestones/:templateId/submit",
  authenticate,
  authorize("student"),
  milestoneUpload,
  submitMilestone,
);

router.get(
  "/:id/milestones/:templateId",
  authenticate,
  authorize("student", "supervisor", "admin"),
  getMilestoneDetail,
);

// ============================================================
// PHASE 5 SUPERVISOR ASSIGNMENT
// ============================================================

router.patch(
  "/:id/supervisor",
  authenticate,
  authorize("admin"),
  assignSupervisor,
);

// ============================================================
// PHASE 7 — EVALUATION ASSIGNMENT ROUTES
// ============================================================

router.post(
  "/:id/evaluations",
  authenticate,
  authorize("admin"),
  assignEvaluatorValidator,
  assignEvaluator,
);

router.get(
  "/:id/evaluations",
  authenticate,
  authorize("admin"),
  getProjectEvaluations,
);

// ============================================================
// PHASE 8 — PRESENTATION SCHEDULE ROUTE
// ============================================================

router.get(
  "/:id/presentation",
  authenticate,
  authorize("student", "supervisor", "admin", "evaluator"),
  getProjectPresentation,
);

module.exports = router;
