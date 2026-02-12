const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { authenticate } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/admin");
const validate = require("../middleware/validate");
const { adminValidations } = require("../utils/validators");

// All routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// User management
router.get(
  "/users",
  adminValidations.listUsers,
  validate,
  adminController.getUsers,
);

router.get("/users/:id", adminController.getUser);

router.patch(
  "/users/:id/status",
  adminValidations.updateStatus,
  validate,
  adminController.updateUserStatus,
);

router.patch(
  "/users/:id/subscription",
  adminValidations.updateSubscription,
  validate,
  adminController.updateUserSubscription,
);

router.patch(
  "/users/:id/role",
  adminValidations.updateRole,
  validate,
  adminController.updateUserRole,
);

router.delete("/users/:id", adminController.deleteUser);

// Statistics
router.get("/stats/overview", adminController.getOverviewStats);

router.get(
  "/stats/usage",
  adminValidations.usageStats,
  validate,
  adminController.getUsageStats,
);

// Admin logs
router.get("/logs", adminController.getAdminLogs);

// Feedback
router.get("/feedback", adminController.getFeedback);

module.exports = router;
