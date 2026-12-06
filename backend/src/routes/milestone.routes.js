
const express = require("express");
const {
  listTemplates,
  createTemplate,
  updateTemplate,
} = require("../controllers/milestone.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const {
  createTemplateValidator,
  updateTemplateValidator,
} = require("../validators/milestone.validator");

const {
  getProjects,
  assignSupervisor,
} = require("../controllers/project.controller");


const router = express.Router();

// All authenticated users can view templates
router.get("/", authenticate, listTemplates);

// Admin only
router.post(
  "/",
  authenticate,
  authorize("admin"),
  createTemplateValidator,
  createTemplate,
);

router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  updateTemplateValidator,
  updateTemplate,
);

module.exports = router;
