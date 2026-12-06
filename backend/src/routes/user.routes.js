const express = require("express");
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  getActiveSupervisors,
  getActiveEvaluators,
} = require("../controllers/user.controller");

const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");

const router = express.Router();

/**
 * Admin User Management
 */
router.get("/", authenticate, authorize("admin"), getUsers);
router.post("/", authenticate, authorize("admin"), createUser);

/**
 * Existing dropdown APIs
 */
router.get(
  "/supervisors",
  authenticate,
  authorize("admin"),
  getActiveSupervisors,
);

router.get(
  "/evaluators",
  authenticate,
  authorize("admin"),
  getActiveEvaluators,
);

/**
 * Single user APIs
 */
router.get("/:id", authenticate, authorize("admin"), getUserById);
router.patch("/:id", authenticate, authorize("admin"), updateUser);

module.exports = router;
