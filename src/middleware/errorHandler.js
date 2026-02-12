const { serverError } = require("../utils/responses");

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  // Log error
  console.error("Error:", {
    message: err.message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  // Handle specific error types
  if (err.name === "ValidationError") {
    return res.status(400).json({
      ok: false,
      error: err.message,
      code: "VALIDATION_ERROR",
    });
  }

  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      ok: false,
      error: "Invalid token",
      code: "INVALID_TOKEN",
    });
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      ok: false,
      error: "Token expired",
      code: "TOKEN_EXPIRED",
    });
  }

  // PostgreSQL errors
  if (err.code) {
    switch (err.code) {
      case "23505": // Unique violation
        return res.status(409).json({
          ok: false,
          error: "Resource already exists",
          code: "DUPLICATE_ENTRY",
        });
      case "23503": // Foreign key violation
        return res.status(400).json({
          ok: false,
          error: "Related resource not found",
          code: "FOREIGN_KEY_ERROR",
        });
      case "22P02": // Invalid text representation
        return res.status(400).json({
          ok: false,
          error: "Invalid data format",
          code: "INVALID_DATA",
        });
    }
  }

  // Multer errors
  if (err.name === "MulterError") {
    let message = "File upload error";
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        message = "File size too large";
        break;
      case "LIMIT_FILE_COUNT":
        message = "Too many files";
        break;
      case "LIMIT_UNEXPECTED_FILE":
        message = "Unexpected file field";
        break;
    }
    return res.status(400).json({
      ok: false,
      error: message,
      code: "FILE_UPLOAD_ERROR",
    });
  }

  // Default error response
  const message =
    process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message;

  return serverError(res, message);
};

/**
 * 404 handler
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    ok: false,
    error: `Route ${req.method} ${req.path} not found`,
    code: "NOT_FOUND",
  });
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
