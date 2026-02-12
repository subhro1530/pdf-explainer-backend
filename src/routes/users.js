const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { userValidations } = require("../utils/validators");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// All routes require authentication
router.use(authenticate);

// Get profile
router.get("/profile", userController.getProfile);

// Update profile
router.patch(
  "/profile",
  logRequest(ACTION_TYPES.PROFILE_UPDATE),
  userValidations.updateProfile,
  validate,
  userController.updateProfile,
);

// Change password
router.patch(
  "/change-password",
  userValidations.changePassword,
  validate,
  userController.changePassword,
);

// Delete account
router.delete(
  "/account",
  userValidations.deleteAccount,
  validate,
  userController.deleteAccount,
);

// Get usage stats
router.get("/usage-stats", userController.getUsageStats);

module.exports = router;
