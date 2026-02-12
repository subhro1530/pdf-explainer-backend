const express = require("express");
const router = express.Router();
const pdfController = require("../controllers/pdfController");
const { authenticate } = require("../middleware/auth");
const { logRequest } = require("../middleware/logging");
const { ACTION_TYPES } = require("../config/constants");

// All routes require authentication
router.use(authenticate);

// Upload PDF
router.post(
  "/upload",
  logRequest(ACTION_TYPES.PDF_UPLOAD),
  pdfController.upload.single("file"),
  pdfController.uploadPDF,
);

// Get sessions
router.get("/sessions", pdfController.getSessions);

// Delete session
router.delete("/sessions/:id", pdfController.deleteSession);

module.exports = router;
