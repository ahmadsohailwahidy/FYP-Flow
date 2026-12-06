const { sendError } = require("../utils/response.utils");

/**
 * authorize — Role-Based Access Control (RBAC) middleware factory.
 *
 * Returns a middleware function that checks whether the currently
 * authenticated user's role is included in the list of allowed roles.
 *
 * IMPORTANT: Always mount authenticate BEFORE authorize on any route.
 * authorize depends on req.user being set by authenticate first.
 *
 * Usage:
 *   router.get("/admin-only", authenticate, authorize("admin"), handler);
 *   router.get("/shared",     authenticate, authorize("admin", "supervisor"), handler);
 *
 * Valid roles (from UserRole enum in schema.prisma):
 *   student | supervisor | admin | evaluator
 *
 * Returns 403 if req.user.role is not in the allowedRoles list.
 *
 * @param {...string} allowedRoles - One or more role strings
 * @returns {import('express').RequestHandler}
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Defensive check: authenticate should always run first, but guard anyway
    if (!req.user || !req.user.role) {
      return sendError(
        res,
        "Authentication required. Please log in before accessing this resource.",
        401,
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        `You are not authorized to access this resource. ` +
          `Required role: ${allowedRoles.join(" or ")}. ` +
          `Your role: ${req.user.role}.`,
        403,
      );
    }

    next();
  };
};

module.exports = { authorize };
