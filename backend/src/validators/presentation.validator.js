const { body, validationResult } = require("express-validator");
const { sendError } = require("../utils/response.utils");

/**
 * Reusable result handler — runs at the end of every validation chain.
 * Returns 400 with field-level errors if any rule failed.
 */
const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return sendError(
      res,
      "Validation failed. Please check your input.",
      400,
      errors,
    );
  }
  next();
};

/**
 * Validation for POST /api/presentations (Admin creates a schedule)
 * Required: project_id, scheduled_date, time_slot, venue
 * Optional: panel_info
 */
const createPresentationValidator = [
  body("project_id")
    .notEmpty()
    .withMessage("Project is required.")
    .isInt({ gt: 0 })
    .withMessage("project_id must be a valid positive integer."),

  body("scheduled_date")
    .notEmpty()
    .withMessage("Scheduled date is required.")
    .isISO8601()
    .withMessage("Scheduled date must be a valid date (YYYY-MM-DD)."),

  body("time_slot")
    .trim()
    .notEmpty()
    .withMessage("Time slot is required.")
    .isLength({ max: 100 })
    .withMessage("Time slot must not exceed 100 characters."),

  body("venue")
    .trim()
    .notEmpty()
    .withMessage("Venue is required.")
    .isLength({ max: 200 })
    .withMessage("Venue must not exceed 200 characters."),

  body("panel_info").optional({ nullable: true, checkFalsy: true }).trim(),

  validateRequest,
];

/**
 * Validation for PUT /api/presentations/:id (Admin updates draft schedule)
 * All fields optional — only provided fields are updated.
 */
const updatePresentationValidator = [
  body("scheduled_date")
    .optional()
    .isISO8601()
    .withMessage("Scheduled date must be a valid date if provided."),

  body("time_slot")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Time slot cannot be empty if provided.")
    .isLength({ max: 100 })
    .withMessage("Time slot must not exceed 100 characters."),

  body("venue")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Venue cannot be empty if provided.")
    .isLength({ max: 200 })
    .withMessage("Venue must not exceed 200 characters."),

  body("panel_info").optional({ nullable: true, checkFalsy: true }).trim(),

  validateRequest,
];

module.exports = { createPresentationValidator, updatePresentationValidator };
