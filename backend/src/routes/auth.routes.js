const express = require("express");
const { login, getMe } = require("../controllers/auth.controller");
const { loginValidator } = require("../validators/auth.validator");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const { sendSuccess } = require("../utils/response.utils");

const router = express.Router();

// ============================================================
// PUBLIC ROUTES
// ============================================================

/**
 * POST /api/auth/login
 * Authenticate with email + password and receive a JWT token.
 * Validation runs before the controller — invalid input returns 400.
 */
router.post("/login", loginValidator, login);

// ============================================================
// PROTECTED ROUTES — require valid JWT
// ============================================================

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 * Accessible by any valid authenticated user regardless of role.
 */
router.get("/me", authenticate, getMe);

/**
 * GET /api/auth/admin-only
 * Test route — confirms that admin role middleware works correctly.
 * Returns 403 if the authenticated user is not an admin.
 */
router.get("/admin-only", authenticate, authorize("admin"), (req, res) => {
  return sendSuccess(
    res,
    {
      userId: req.user.userId,
      role: req.user.role,
      accessLevel: "admin",
    },
    "Admin-only route accessed successfully.",
  );
});

/**
 * GET /api/auth/supervisor-or-admin
 * Test route — confirms that multi-role authorization works correctly.
 * Returns 403 if the authenticated user is neither supervisor nor admin.
 */
router.get(
  "/supervisor-or-admin",
  authenticate,
  authorize("supervisor", "admin"),
  (req, res) => {
    return sendSuccess(
      res,
      {
        userId: req.user.userId,
        role: req.user.role,
        accessLevel: "supervisor or admin",
      },
      "Supervisor/Admin route accessed successfully.",
    );
  },
);

module.exports = router;
