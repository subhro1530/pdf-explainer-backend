module.exports = {
  // User roles
  ROLES: {
    USER: "user",
    ADMIN: "admin",
  },

  // User statuses
  USER_STATUS: {
    ACTIVE: "active",
    SUSPENDED: "suspended",
    BANNED: "banned",
    PENDING: "pending",
  },

  // Subscription tiers
  SUBSCRIPTION_TIERS: {
    FREE: "free",
    STARTER: "starter",
    PRO: "pro",
    ENTERPRISE: "enterprise",
  },

  // Difficulty modes
  DIFFICULTY_MODES: {
    EASY: "easy",
    MODERATE: "moderate",
    HARD: "hard",
  },

  // Feedback types
  FEEDBACK_TYPES: {
    HELPFUL: "helpful",
    NOT_HELPFUL: "not_helpful",
    INCORRECT: "incorrect",
    TOO_SIMPLE: "too_simple",
    TOO_COMPLEX: "too_complex",
  },

  // Action types for usage logs
  ACTION_TYPES: {
    LOGIN: "login",
    REGISTER: "register",
    EXPLAIN: "explain",
    BOOKMARK_CREATE: "bookmark_create",
    BOOKMARK_DELETE: "bookmark_delete",
    PDF_UPLOAD: "pdf_upload",
    EXPORT: "export",
    PASSWORD_RESET: "password_reset",
    PROFILE_UPDATE: "profile_update",
    SUBSCRIPTION_UPGRADE: "subscription_upgrade",
    SUBSCRIPTION_CANCEL: "subscription_cancel",
  },

  // Password requirements
  PASSWORD_MIN_LENGTH: 8,

  // Bcrypt rounds
  BCRYPT_ROUNDS: 12,

  // Pagination defaults
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,

  // Token expiry times (in milliseconds)
  EMAIL_VERIFICATION_EXPIRY: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET_EXPIRY: 60 * 60 * 1000, // 1 hour

  // Rate limiting
  AUTH_RATE_LIMIT: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 requests per window
  },

  // File upload limits
  MAX_PDF_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_FILE_TYPES: ["application/pdf"],
};
