const { body, validationResult } = require("express-validator");
const { sendError } = require("../utils/response.utils");

/**
 * Reusable result handler — runs after a validation chain.
 * Returns 400 with formatted errors if any rule failed.
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return sendError(
      res,
      "Validation failed. Please check your input.",
      400,
      formatted,
    );
  }
  next();
};

/** Validation for POST /api/milestone-templates */
const createTemplateValidator = [
  body("name").trim().notEmpty().withMessage("Milestone name is required."),
  body("order_index")
    .notEmpty()
    .withMessage("Order index is required.")
    .isInt({ min: 1 })
    .withMessage("Order index must be a positive integer."),
  body("due_date")
    .notEmpty()
    .withMessage("Due date is required.")
    .isISO8601()
    .withMessage("Due date must be a valid date (YYYY-MM-DD)."),
  body("open_date")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("Open date must be a valid date if provided."),
  validateRequest,
];

/** Validation for PUT /api/milestone-templates/:id (all fields optional) */
const updateTemplateValidator = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Milestone name cannot be empty."),
  body("order_index")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Order index must be a positive integer."),
  body("due_date")
    .optional()
    .isISO8601()
    .withMessage("Due date must be a valid date."),
  body("open_date")
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage("Open date must be a valid date if provided."),
  validateRequest,
];

/** Validation for POST /api/milestones/:submissionId/feedback */
const feedbackValidator = [
  body("comments")
    .trim()
    .notEmpty()
    .withMessage("Feedback comments are required."),
  body("status_given")
    .notEmpty()
    .withMessage("Review decision is required.")
    .isIn(["accepted", "needs_improvement"])
    .withMessage('Decision must be "accepted" or "needs_improvement".'),
  validateRequest,
];

module.exports = {
  createTemplateValidator,
  updateTemplateValidator,
  feedbackValidator,
};
