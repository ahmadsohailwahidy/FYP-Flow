const express = require("express");
const {
  listPortalProjects,
  getPortalProjectDetail,
  likePortalProject,
  unlikePortalProject,
  createPortalComment,
} = require("../controllers/portal.controller");

const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");

const router = express.Router();

router.get("/projects", authenticate, listPortalProjects);

router.get("/projects/:id", authenticate, getPortalProjectDetail);

router.post(
  "/projects/:id/like",
  authenticate,
  authorize("student"),
  likePortalProject,
);

router.delete(
  "/projects/:id/like",
  authenticate,
  authorize("student"),
  unlikePortalProject,
);

router.post(
  "/projects/:id/comments",
  authenticate,
  authorize("student"),
  createPortalComment,
);

module.exports = router;
