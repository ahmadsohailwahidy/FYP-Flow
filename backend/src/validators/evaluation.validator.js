const { body, validationResult } = require("express-validator");
const { sendError } = require("../utils/response.utils");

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
 * Validation for POST /api/projects/:id/evaluations
 * Admin assigns evaluator to a project.
 * Required: evaluator_id
 */
const assignEvaluatorValidator = [
  body("evaluator_id")
    .notEmpty()
    .withMessage("evaluator_id is required.")
    .isInt({ gt: 0 })
    .withMessage("evaluator_id must be a valid positive integer."),

  validateRequest,
];

/**
 * Validation for PUT /api/evaluations/:id/scores
 * Evaluator saves/updates scores.
 * Required: scores — an array of { rubric_criterion_id, score, comments? }
 */
const submitScoresValidator = [
  body("scores")
    .isArray({ min: 1 })
    .withMessage("scores must be a non-empty array."),

  body("scores.*.rubric_criterion_id")
    .isInt({ gt: 0 })
    .withMessage(
      "Each score entry must have a valid positive integer rubric_criterion_id.",
    ),

  body("scores.*.score")
    .isFloat({ min: 0 })
    .withMessage("Each score must be a number greater than or equal to 0."),

  body("scores.*.comments")
    .optional({ nullable: true, checkFalsy: true })
    .trim(),

  validateRequest,
];

module.exports = {
  assignEvaluatorValidator,
  submitScoresValidator,
};
