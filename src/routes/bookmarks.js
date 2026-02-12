const express = require("express");
const router = express.Router();
const bookmarkController = require("../controllers/bookmarkController");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { bookmarkValidations } = require("../utils/validators");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// All routes require authentication
router.use(authenticate);

// Export bookmarks (must be before /:id to avoid conflict)
router.get("/export", bookmarkController.exportBookmarks);

// Bulk delete (must be before /:id to avoid conflict)
router.delete(
  "/bulk",
  bookmarkValidations.bulkDelete,
  validate,
  bookmarkController.bulkDeleteBookmarks,
);

// List bookmarks
router.get(
  "/",
  bookmarkValidations.list,
  validate,
  bookmarkController.getBookmarks,
);

// Create bookmark
router.post(
  "/",
  logRequest(ACTION_TYPES.BOOKMARK_CREATE),
  bookmarkValidations.create,
  validate,
  bookmarkController.createBookmark,
);

// Get single bookmark
router.get("/:id", bookmarkController.getBookmark);

// Update bookmark
router.patch(
  "/:id",
  bookmarkValidations.update,
  validate,
  bookmarkController.updateBookmark,
);

// Delete bookmark
router.delete(
  "/:id",
  logRequest(ACTION_TYPES.BOOKMARK_DELETE),
  bookmarkController.deleteBookmark,
);

module.exports = router;
