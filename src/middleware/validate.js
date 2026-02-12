const { validationResult } = require("express-validator");
const { error } = require("../utils/responses");

/**
 * Validation middleware - checks for validation errors
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));

    return error(res, errorMessages[0].message, 400, "VALIDATION_ERROR", {
      errors: errorMessages,
    });
  }

  next();
};

module.exports = validate;
