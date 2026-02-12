const UsageLog = require("../models/UsageLog");
const { getClientIp, getUserAgent } = require("../utils/helpers");

/**
 * Log API requests to usage_logs table
 */
const logRequest = (actionType) => {
  return async (req, res, next) => {
    const startTime = Date.now();

    // Store original end function
    const originalEnd = res.end;

    // Override end to capture response
    res.end = async function (chunk, encoding) {
      const responseTime = Date.now() - startTime;
      const success = res.statusCode >= 200 && res.statusCode < 400;

      // Log asynchronously - don't block response
      setImmediate(async () => {
        try {
          await UsageLog.create({
            userId: req.user?.id || null,
            actionType,
            requestDetails: {
              method: req.method,
              path: req.path,
              query: req.query,
              body: sanitizeBody(req.body),
            },
            responseTimeMs: responseTime,
            success,
            errorMessage: success ? null : extractErrorMessage(chunk),
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (err) {
          console.error("Failed to log request:", err.message);
        }
      });

      // Call original end
      originalEnd.call(this, chunk, encoding);
    };

    next();
  };
};

/**
 * Sanitize request body for logging (remove sensitive data)
 */
const sanitizeBody = (body) => {
  if (!body) return null;

  const sanitized = { ...body };

  // Remove sensitive fields
  const sensitiveFields = [
    "password",
    "currentPassword",
    "newPassword",
    "passwordHash",
    "token",
    "refreshToken",
    "apiKey",
    "secret",
  ];

  sensitiveFields.forEach((field) => {
    if (sanitized[field]) {
      sanitized[field] = "[REDACTED]";
    }
  });

  return sanitized;
};

/**
 * Extract error message from response chunk
 */
const extractErrorMessage = (chunk) => {
  if (!chunk) return null;

  try {
    const body = JSON.parse(chunk.toString());
    return body.error || body.message || null;
  } catch {
    return null;
  }
};

/**
 * Simple request logger for development
 */
const devLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });

  next();
};

module.exports = {
  logRequest,
  devLogger,
};
