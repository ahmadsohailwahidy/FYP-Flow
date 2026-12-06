const { body, validationResult } = require("express-validator");
const { sendError } = require("../utils/response.utils");

/**
 * Reusable result handler — placed at the end of every validation chain.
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
 * Validation for POST /api/rubrics
 * Required: name
 * Optional: description
 */
const createRubricValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Rubric name is required.")
    .isLength({ max: 150 })
    .withMessage("Rubric name must not exceed 150 characters."),

  body("description").optional({ nullable: true, checkFalsy: true }).trim(),

  validateRequest,
];

/**
 * Validation for POST /api/rubrics/:id/criteria
 * Required: criterion_name, max_score, order_index
 * Optional: description, weight
 */
const createCriterionValidator = [
  body("criterion_name")
    .trim()
    .notEmpty()
    .withMessage("Criterion name is required.")
    .isLength({ max: 200 })
    .withMessage("Criterion name must not exceed 200 characters."),

  body("description").optional({ nullable: true, checkFalsy: true }).trim(),

  body("max_score")
    .notEmpty()
    .withMessage("Maximum score is required.")
    .isFloat({ gt: 0 })
    .withMessage("Maximum score must be a positive number greater than 0."),

  body("weight")
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ gt: 0 })
    .withMessage("Weight must be a positive number if provided."),

  body("order_index")
    .notEmpty()
    .withMessage("Order index is required.")
    .isInt({ min: 1 })
    .withMessage("Order index must be a positive integer."),

  validateRequest,
];

module.exports = {
  createRubricValidator,
  createCriterionValidator,
};
