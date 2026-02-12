const multer = require("multer");
const PdfSession = require("../models/PdfSession");
const HashService = require("../services/hashService");
const {
  success,
  error,
  created,
  notFound,
  paginated,
} = require("../utils/responses");
const {
  getPagination,
  buildPaginationResponse,
  isValidUUID,
} = require("../utils/helpers");
const { MAX_PDF_SIZE, ALLOWED_FILE_TYPES } = require("../config/constants");

// Configure multer for PDF uploads
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_PDF_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_FILE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"), false);
    }
  },
});

/**
 * POST /api/pdf/upload
 */
const uploadPDF = async (req, res, next) => {
  try {
    if (!req.file) {
      return error(res, "No file uploaded", 400);
    }

    const file = req.file;
    const pdfHash = HashService.hashBuffer(file.buffer);

    // Check if session already exists for this PDF
    let session = await PdfSession.findByHashAndUser(pdfHash, req.user.id);

    if (session) {
      // Update last accessed
      await PdfSession.updateLastAccessed(session.id);
      return success(
        res,
        {
          sessionId: session.id,
          pdfHash: session.pdf_hash,
          pdfName: session.pdf_name,
          pageCount: session.page_count,
          isExisting: true,
        },
        "PDF session found",
      );
    }

    // Create new session
    session = await PdfSession.create({
      userId: req.user.id,
      pdfName: file.originalname,
      pdfHash,
      fileSizeBytes: file.size,
      // Note: Page count extraction would require a PDF library like pdf-lib
      pageCount: null,
    });

    return created(
      res,
      {
        sessionId: session.id,
        pdfHash: session.pdf_hash,
        pdfName: session.pdf_name,
        pageCount: session.page_count,
      },
      "PDF uploaded successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/pdf/sessions
 */
const getSessions = async (req, res, next) => {
  try {
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await PdfSession.findByUser({
      userId: req.user.id,
      page,
      limit,
    });

    return paginated(
      res,
      { sessions: result.sessions },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/pdf/sessions/:id
 */
const deleteSession = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return error(res, "Invalid session ID", 400);
    }

    // Check ownership
    const session = await PdfSession.findByIdAndUser(id, req.user.id);
    if (!session) {
      return notFound(res, "Session not found");
    }

    await PdfSession.delete(id);

    return success(res, {}, "Session deleted");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  upload,
  uploadPDF,
  getSessions,
  deleteSession,
};
