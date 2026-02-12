const { body, param, query } = require("express-validator");
const {
  PASSWORD_MIN_LENGTH,
  DIFFICULTY_MODES,
  FEEDBACK_TYPES,
  SUBSCRIPTION_TIERS,
  USER_STATUS,
  ROLES,
} = require("../config/constants");

/**
 * Common validation rules
 */
const commonValidations = {
  email: body("email")
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email address"),

  password: body("password")
    .isLength({ min: PASSWORD_MIN_LENGTH })
    .withMessage(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number"),

  newPassword: body("newPassword")
    .isLength({ min: PASSWORD_MIN_LENGTH })
    .withMessage(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number"),

  uuid: (field) => param(field).isUUID().withMessage(`Invalid ${field} format`),

  optionalString: (field) => body(field).optional().trim().isString(),

  pagination: [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .toInt()
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt()
      .withMessage("Limit must be between 1 and 100"),
  ],
};

/**
 * Auth validations
 */
const authValidations = {
  register: [
    commonValidations.email,
    commonValidations.password,
    body("fullName")
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Full name must be between 2 and 100 characters"),
    body("role")
      .optional()
      .isIn(Object.values(ROLES))
      .withMessage("Invalid role"),
    body("adminPassphrase").optional().isString(),
  ],

  login: [
    commonValidations.email,
    body("password").notEmpty().withMessage("Password is required"),
  ],

  forgotPassword: [commonValidations.email],

  resetPassword: [
    body("token").notEmpty().withMessage("Token is required"),
    commonValidations.newPassword,
  ],

  refreshToken: [
    body("refreshToken").notEmpty().withMessage("Refresh token is required"),
  ],
};

/**
 * User validations
 */
const userValidations = {
  updateProfile: [
    body("fullName")
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Full name must be between 2 and 100 characters"),
    body("avatarUrl")
      .optional()
      .trim()
      .isURL()
      .withMessage("Avatar URL must be a valid URL"),
  ],

  changePassword: [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),
    commonValidations.newPassword,
  ],

  deleteAccount: [
    body("password")
      .notEmpty()
      .withMessage("Password is required to confirm deletion"),
  ],
};

/**
 * Bookmark validations
 */
const bookmarkValidations = {
  create: [
    body("highlightedText")
      .trim()
      .notEmpty()
      .withMessage("Highlighted text is required")
      .isLength({ max: 5000 })
      .withMessage("Highlighted text must be less than 5000 characters"),
    body("explanation")
      .trim()
      .notEmpty()
      .withMessage("Explanation is required"),
    body("pageNumber")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page number must be a positive integer"),
    body("pdfName")
      .optional()
      .trim()
      .isLength({ max: 255 })
      .withMessage("PDF name must be less than 255 characters"),
    body("pdfHash")
      .optional()
      .trim()
      .isLength({ max: 64 })
      .withMessage("PDF hash must be less than 64 characters"),
    body("difficultyMode")
      .optional()
      .isIn(Object.values(DIFFICULTY_MODES))
      .withMessage("Invalid difficulty mode"),
    body("tags").optional().isArray().withMessage("Tags must be an array"),
  ],

  update: [
    body("tags").optional().isArray().withMessage("Tags must be an array"),
    body("isFavorite")
      .optional()
      .isBoolean()
      .withMessage("isFavorite must be a boolean"),
  ],

  bulkDelete: [
    body("ids")
      .isArray({ min: 1 })
      .withMessage("IDs must be a non-empty array"),
    body("ids.*").isUUID().withMessage("Each ID must be a valid UUID"),
  ],

  list: [
    ...commonValidations.pagination,
    query("pdfHash").optional().isString(),
    query("favorite").optional().isBoolean().toBoolean(),
    query("search").optional().isString().trim(),
  ],
};

/**
 * Explanation validations
 */
const explainValidations = {
  explain: [
    body("paragraph")
      .trim()
      .notEmpty()
      .withMessage("Paragraph text is required")
      .isLength({ max: 10000 })
      .withMessage("Paragraph must be less than 10000 characters"),
    body("options")
      .optional()
      .isObject()
      .withMessage("Options must be an object"),
    body("options.difficultyMode")
      .optional()
      .isIn(Object.values(DIFFICULTY_MODES))
      .withMessage("Invalid difficulty mode"),
    body("options.pageNumber")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page number must be a positive integer"),
    body("options.surroundingContext").optional().isString(),
    body("options.previousContext").optional().isString(),
    body("options.followUpAction")
      .optional()
      .isIn(["deeper", "questions", "examples", "simplify", "summarize"])
      .withMessage("Invalid follow-up action"),
  ],

  bulk: [
    body("paragraphs")
      .isArray({ min: 1, max: 10 })
      .withMessage("Paragraphs must be an array with 1-10 items"),
    body("paragraphs.*").trim().notEmpty().isLength({ max: 10000 }),
    body("options").optional().isObject(),
  ],

  history: [
    ...commonValidations.pagination,
    query("pdfSessionId").optional().isUUID(),
  ],
};

/**
 * Feedback validations
 */
const feedbackValidations = {
  create: [
    body("explanationId")
      .optional()
      .isUUID()
      .withMessage("Explanation ID must be a valid UUID"),
    body("rating")
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be between 1 and 5"),
    body("feedbackType")
      .optional()
      .isIn(Object.values(FEEDBACK_TYPES))
      .withMessage("Invalid feedback type"),
    body("comment")
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage("Comment must be less than 1000 characters"),
  ],
};

/**
 * Subscription validations
 */
const subscriptionValidations = {
  upgrade: [
    body("planName")
      .isIn(Object.values(SUBSCRIPTION_TIERS))
      .withMessage("Invalid plan name"),
    body("paymentToken").optional().isString(),
  ],
};

/**
 * Admin validations
 */
const adminValidations = {
  listUsers: [
    ...commonValidations.pagination,
    query("role").optional().isIn(Object.values(ROLES)),
    query("status").optional().isIn(Object.values(USER_STATUS)),
    query("search").optional().isString().trim(),
    query("sortBy")
      .optional()
      .isIn(["createdAt", "email", "fullName", "lastLoginAt"]),
    query("order").optional().isIn(["asc", "desc"]),
  ],

  updateStatus: [
    body("status")
      .isIn(Object.values(USER_STATUS))
      .withMessage("Invalid status"),
  ],

  updateSubscription: [
    body("subscriptionTier")
      .isIn(Object.values(SUBSCRIPTION_TIERS))
      .withMessage("Invalid subscription tier"),
    body("endDate")
      .optional()
      .isISO8601()
      .withMessage("End date must be a valid date"),
  ],

  updateRole: [
    body("role").isIn(Object.values(ROLES)).withMessage("Invalid role"),
  ],

  usageStats: [
    query("startDate")
      .optional()
      .isISO8601()
      .withMessage("Start date must be a valid date"),
    query("endDate")
      .optional()
      .isISO8601()
      .withMessage("End date must be a valid date"),
    query("groupBy").optional().isIn(["day", "week", "month"]),
  ],
};

module.exports = {
  commonValidations,
  authValidations,
  userValidations,
  bookmarkValidations,
  explainValidations,
  feedbackValidations,
  subscriptionValidations,
  adminValidations,
};
