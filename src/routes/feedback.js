const express = require("express");
const router = express.Router();
const feedbackController = require("../controllers/feedbackController");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { feedbackValidations } = require("../utils/validators");

// All routes require authentication
router.use(authenticate);

// Create feedback
router.post(
  "/",
  feedbackValidations.create,
  validate,
  feedbackController.createFeedback,
);

module.exports = router;
