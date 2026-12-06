/**
 * Shared response utilities.
 * Every controller in the system should use these two functions
 * to ensure a consistent JSON envelope across all API responses.
 *
 * Success shape:  { success: true,  message: string, data: any }
 * Error shape:    { success: false, message: string, errors: array }
 */

/**
 * Send a standardized success response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {*} data - The payload to return (object, array, or null)
 * @param {string} message - Human-readable success message
 * @param {number} statusCode - HTTP status code (default: 200)
 */
const sendSuccess = (
  res,
  data = null,
  message = "Operation completed successfully",
  statusCode = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send a standardized error response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {string} message - Human-readable error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {Array} errors - Array of validation or field-level error objects
 */
const sendError = (
  res,
  message = "An unexpected error occurred",
  statusCode = 500,
  errors = [],
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = { sendSuccess, sendError };
