const { verifyToken } = require("../utils/jwt.utils");
const { sendError } = require("../utils/response.utils");

/**
 * authenticate — JWT verification middleware.
 *
 * Reads the Authorization header, extracts the Bearer token,
 * verifies its signature and expiry, then attaches the decoded
 * payload to req.user for downstream middleware and controllers.
 *
 * Usage: mount before any route that requires authentication.
 *   router.get("/me", authenticate, getMe);
 *
 * Decoded req.user shape:
 *   { userId: number, email: string, role: string, iat: number, exp: number }
 *
 * Returns 401 for:
 *   - Missing Authorization header
 *   - Malformed header (not "Bearer <token>")
 *   - Invalid token signature
 *   - Expired token
 */
const authenticate = (req, res, next) => {
  const authHeader =
    req.headers["authorization"] || req.headers["Authorization"];

  // Header must exist and follow "Bearer <token>" format
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendError(
      res,
      "Access denied. No token provided. Please log in.",
      401,
    );
  }

  const token = authHeader.split(" ")[1];

  // Guard against "Bearer " with nothing after it
  if (!token || token.trim() === "") {
    return sendError(res, "Access denied. Token is empty. Please log in.", 401);
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // { userId, email, role, iat, exp }
    next();
  } catch (err) {
    // JsonWebTokenError — bad signature or malformed token
    if (err.name === "JsonWebTokenError") {
      return sendError(res, "Invalid token. Please log in again.", 401);
    }

    // TokenExpiredError — token lifetime has passed
    if (err.name === "TokenExpiredError") {
      return sendError(
        res,
        "Your session has expired. Please log in again.",
        401,
      );
    }

    // Unexpected error — pass to global error handler
    next(err);
  }
};

module.exports = { authenticate };
