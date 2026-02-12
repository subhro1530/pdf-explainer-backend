const crypto = require("crypto");
const {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} = require("../config/constants");

/**
 * Generate a random token
 */
const generateToken = (length = 32) => {
  return crypto.randomBytes(length).toString("hex");
};

/**
 * Calculate pagination values
 */
const getPagination = (page, limit) => {
  const pageNum = Math.max(1, parseInt(page) || DEFAULT_PAGE);
  const limitNum = Math.min(
    MAX_LIMIT,
    Math.max(1, parseInt(limit) || DEFAULT_LIMIT),
  );
  const offset = (pageNum - 1) * limitNum;

  return { page: pageNum, limit: limitNum, offset };
};

/**
 * Build pagination response object
 */
const buildPaginationResponse = (page, limit, total) => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Check if a new month has started since the last reset
 */
const isNewMonth = (lastResetDate) => {
  if (!lastResetDate) return true;

  const now = new Date();
  const lastReset = new Date(lastResetDate);

  return (
    now.getMonth() !== lastReset.getMonth() ||
    now.getFullYear() !== lastReset.getFullYear()
  );
};

/**
 * Get the start of the current month
 */
const getMonthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

/**
 * Get the start of the next month
 */
const getNextMonthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
};

/**
 * Get days until next month reset
 */
const getDaysUntilReset = () => {
  const now = new Date();
  const nextMonth = getNextMonthStart();
  const diffTime = nextMonth - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Sanitize user object for response (remove sensitive fields)
 */
const sanitizeUser = (user) => {
  if (!user) return null;

  const {
    password_hash,
    verification_token,
    reset_password_token,
    reset_password_expires,
    ...safeUser
  } = user;

  return safeUser;
};

/**
 * Convert snake_case to camelCase
 */
const toCamelCase = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(toCamelCase);
  }

  if (obj !== null && typeof obj === "object") {
    return Object.keys(obj).reduce((acc, key) => {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
        letter.toUpperCase(),
      );
      acc[camelKey] = toCamelCase(obj[key]);
      return acc;
    }, {});
  }

  return obj;
};

/**
 * Convert camelCase to snake_case
 */
const toSnakeCase = (obj) => {
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase);
  }

  if (obj !== null && typeof obj === "object") {
    return Object.keys(obj).reduce((acc, key) => {
      const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
      acc[snakeKey] = toSnakeCase(obj[key]);
      return acc;
    }, {});
  }

  return obj;
};

/**
 * Get client IP address
 */
const getClientIp = (req) => {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers["x-real-ip"] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    req.ip ||
    "unknown"
  );
};

/**
 * Get user agent
 */
const getUserAgent = (req) => {
  return req.headers["user-agent"] || "unknown";
};

/**
 * Delay execution
 */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Check if value is a valid UUID
 */
const isValidUUID = (value) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
};

/**
 * Truncate text to specified length
 */
const truncate = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
};

module.exports = {
  generateToken,
  getPagination,
  buildPaginationResponse,
  isNewMonth,
  getMonthStart,
  getNextMonthStart,
  getDaysUntilReset,
  sanitizeUser,
  toCamelCase,
  toSnakeCase,
  getClientIp,
  getUserAgent,
  delay,
  isValidUUID,
  truncate,
};
