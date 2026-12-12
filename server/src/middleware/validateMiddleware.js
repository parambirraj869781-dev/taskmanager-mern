// Validation middleware: reads express-validator results and returns a clean 400 error
const { validationResult } = require('express-validator');

/**
 * Runs after express-validator route rules.
 * If any validation rule failed, responds with HTTP 400 and a list of field errors.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return res.status(400).json({
    message: errors[0].message,
    errors,
  });
}

module.exports = { validateRequest };
