const express = require("express");
const router = express.Router();
const explainController = require("../controllers/explainController");
const { authenticate } = require("../middleware/auth");
const { checkRequestLimit } = require("../middleware/rateLimit");
const validate = require("../middleware/validate");
const { explainValidations } = require("../utils/validators");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// All routes require authentication
router.use(authenticate);

// Get explanation
router.post(
  "/",
  checkRequestLimit,
  logRequest(ACTION_TYPES.EXPLAIN),
  explainValidations.explain,
  validate,
  explainController.explain,
);

// Bulk explanations (Pro/Enterprise only)
router.post(
  "/bulk",
  checkRequestLimit,
  logRequest(ACTION_TYPES.EXPLAIN),
  explainValidations.bulk,
  validate,
  explainController.bulkExplain,
);

// Get explanation history
router.get(
  "/history",
  explainValidations.history,
  validate,
  explainController.getHistory,
);

module.exports = router;
