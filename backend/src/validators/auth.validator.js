const { body, validationResult } = require("express-validator");
const { sendError } = require("../utils/response.utils");

/**
 * Reusable validation result handler.
 * Call this middleware AFTER your validation chain rules.
 * If any rule failed, it collects all errors and returns a 400 response
 * using the standard sendError envelope before the request reaches
 * the controller.
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Format errors into a simple array: [{ field, message }]
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return sendError(
      res,
      "Validation failed. Please check your input.",
      400,
      formattedErrors,
    );
  }

  next();
};

/**
 * Validation rules for POST /api/auth/login
 *
 * Rules:
 *  - email: required, must be a valid email format
 *  - password: required, minimum 6 characters
 */
const loginValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Password is required.")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters."),

  // Run the result handler as the last step in the validation chain
  validateRequest,
];

module.exports = { loginValidator, validateRequest };
