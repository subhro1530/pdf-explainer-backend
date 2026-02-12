const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { authValidations } = require("../utils/validators");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// Rate limiting for auth routes
const rateLimit = require("express-rate-limit");
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: { ok: false, error: "Too many attempts. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Register
router.post(
  "/register",
  authLimiter,
  logRequest(ACTION_TYPES.REGISTER),
  authValidations.register,
  validate,
  authController.register,
);

// Login
router.post(
  "/login",
  authLimiter,
  logRequest(ACTION_TYPES.LOGIN),
  authValidations.login,
  validate,
  authController.login,
);

// Logout
router.post("/logout", authenticate, authController.logout);

// Refresh token
router.post(
  "/refresh-token",
  authValidations.refreshToken,
  validate,
  authController.refreshToken,
);

// Forgot password
router.post(
  "/forgot-password",
  authLimiter,
  authValidations.forgotPassword,
  validate,
  authController.forgotPassword,
);

// Reset password
router.post(
  "/reset-password",
  authLimiter,
  logRequest(ACTION_TYPES.PASSWORD_RESET),
  authValidations.resetPassword,
  validate,
  authController.resetPassword,
);

// Verify email
router.get("/verify-email/:token", authController.verifyEmail);

// Get current user
router.get("/me", authenticate, authController.getMe);

module.exports = router;
