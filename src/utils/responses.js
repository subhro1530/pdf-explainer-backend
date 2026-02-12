/**
 * Send a success response
 */
const success = (res, data = {}, message = null, statusCode = 200) => {
  const response = { ok: true };

  if (data && Object.keys(data).length > 0) {
    Object.assign(response, data);
  }

  if (message) {
    response.message = message;
  }

  return res.status(statusCode).json(response);
};

/**
 * Send an error response
 */
const error = (res, message, statusCode = 400, code = null, details = null) => {
  const response = {
    ok: false,
    error: message,
  };

  if (code) {
    response.code = code;
  }

  if (details) {
    response.details = details;
  }

  return res.status(statusCode).json(response);
};

/**
 * Send a paginated response
 */
const paginated = (res, data, pagination, message = null) => {
  const response = {
    ok: true,
    ...data,
    pagination,
  };

  if (message) {
    response.message = message;
  }

  return res.status(200).json(response);
};

/**
 * Send a created response (201)
 */
const created = (res, data = {}, message = null) => {
  return success(res, data, message, 201);
};

/**
 * Send a no content response (204)
 */
const noContent = (res) => {
  return res.status(204).send();
};

/**
 * Common error responses
 */
const unauthorized = (res, message = "Unauthorized") => {
  return error(res, message, 401, "UNAUTHORIZED");
};

const forbidden = (res, message = "Forbidden") => {
  return error(res, message, 403, "FORBIDDEN");
};

const notFound = (res, message = "Resource not found") => {
  return error(res, message, 404, "NOT_FOUND");
};

const conflict = (res, message = "Resource already exists") => {
  return error(res, message, 409, "CONFLICT");
};

const tooManyRequests = (res, message = "Rate limit exceeded") => {
  return error(res, message, 429, "RATE_LIMIT_EXCEEDED");
};

const serverError = (res, message = "Internal server error") => {
  return error(res, message, 500, "SERVER_ERROR");
};

module.exports = {
  success,
  error,
  paginated,
  created,
  noContent,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  tooManyRequests,
  serverError,
};
