const express = require("express");
const router = express.Router();
const subscriptionController = require("../controllers/subscriptionController");
const { authenticate, optionalAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { subscriptionValidations } = require("../utils/validators");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// Get all plans (public)
router.get("/plans", optionalAuth, subscriptionController.getPlans);

// Protected routes
router.use(authenticate);

// Upgrade subscription
router.post(
  "/upgrade",
  logRequest(ACTION_TYPES.SUBSCRIPTION_UPGRADE),
  subscriptionValidations.upgrade,
  validate,
  subscriptionController.upgradePlan,
);

// Cancel subscription
router.post(
  "/cancel",
  logRequest(ACTION_TYPES.SUBSCRIPTION_CANCEL),
  subscriptionController.cancelSubscription,
);

// Check request limit
router.get("/check-limit", subscriptionController.checkLimit);

module.exports = router;
