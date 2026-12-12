const { sendError } = require("../utils/response.utils");

/**
 * 404 Not Found Handler
 * Mounted after all valid routes. Catches any request that did not
 * match a defined route and returns a structured 404 response.
 */
const notFoundHandler = (req, res) => {
  return sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    404,
  );
};

/**
 * Global Error Handler
 * Must be registered as the LAST middleware in app.js (four parameters).
 * Catches all errors passed via next(err) from any route or middleware.
 * Maps known error types to appropriate HTTP responses.
 *
 * @param {Error} err - The error object
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const globalErrorHandler = (err, req, res, next) => {
  // Log full error in development for debugging
  if (process.env.NODE_ENV !== "production") {
    // Log errors in all environments for debugging
    console.error("--- Global Error Handler ---");
    console.error("Route:", req.method, req.originalUrl);
    console.error("Error Name:", err.name);
    console.error("Error Message:", err.message);
    console.error("Error Code:", err.code);
    console.error("Stack:", err.stack);
    console.error("----------------------------");
  }

  // Prisma: Unique constraint violation (e.g. duplicate email)
  if (err.code === "P2002") {
    const field = err.meta?.target ? err.meta.target.join(", ") : "field";
    return sendError(res, `A record with this ${field} already exists.`, 409);
  }

  // Prisma: Record not found (e.g. update/delete on non-existent record)
  if (err.code === "P2025") {
    return sendError(res, "The requested record was not found.", 404);
  }

  // Prisma: Foreign key constraint violation
  if (err.code === "P2003") {
    return sendError(
      res,
      "Related record does not exist. Please check your input.",
      400,
    );
  }

  // JWT: Token signature invalid
  if (err.name === "JsonWebTokenError") {
    return sendError(res, "Invalid token. Please log in again.", 401);
  }

  // JWT: Token expired
  if (err.name === "TokenExpiredError") {
    return sendError(
      res,
      "Your session has expired. Please log in again.",
      401,
    );
  }

  // Multer: File too large
  if (err.code === "LIMIT_FILE_SIZE") {
    return sendError(
      res,
      "Uploaded file exceeds the maximum allowed size of 10 MB.",
      400,
    );
  }

  // Express body-parser: Malformed JSON
  if (err.type === "entity.parse.failed") {
    return sendError(res, "Invalid JSON in request body.", 400);
  }

  // Fallback: use statusCode attached to error if available, otherwise 500
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode === 500
      ? "Internal server error"
      : err.message || "An error occurred";

  return sendError(res, message, statusCode);
};

module.exports = { notFoundHandler, globalErrorHandler };
