const Bookmark = require("../models/Bookmark");
const ExportService = require("../services/exportService");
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

/**
 * GET /api/bookmarks
 */
const getBookmarks = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(
      req.query.page,
      req.query.limit,
    );
    const { pdfHash, favorite, search } = req.query;

    const result = await Bookmark.findByUser({
      userId: req.user.id,
      page,
      limit,
      pdfHash,
      favorite:
        favorite === "true" ? true : favorite === "false" ? false : undefined,
      search,
    });

    return paginated(
      res,
      { bookmarks: result.bookmarks },
      buildPaginationResponse(page, limit, result.total),
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/bookmarks
 */
const createBookmark = async (req, res, next) => {
  try {
    const {
      highlightedText,
      explanation,
      pageNumber,
      pdfName,
      pdfHash,
      difficultyMode,
      tags,
    } = req.body;

    const bookmark = await Bookmark.create({
      userId: req.user.id,
      highlightedText,
      explanation,
      pageNumber,
      pdfName,
      pdfHash,
      difficultyMode,
      tags,
    });

    return created(res, { bookmark }, "Bookmark created");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/bookmarks/:id
 */
const getBookmark = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return error(res, "Invalid bookmark ID", 400);
    }

    const bookmark = await Bookmark.findByIdAndUser(id, req.user.id);
    if (!bookmark) {
      return notFound(res, "Bookmark not found");
    }

    return success(res, { bookmark });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/bookmarks/:id
 */
const updateBookmark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tags, isFavorite } = req.body;

    if (!isValidUUID(id)) {
      return error(res, "Invalid bookmark ID", 400);
    }

    // Check ownership
    const existing = await Bookmark.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return notFound(res, "Bookmark not found");
    }

    const bookmark = await Bookmark.update(id, { tags, isFavorite });

    return success(res, { bookmark }, "Bookmark updated");
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/bookmarks/:id
 */
const deleteBookmark = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return error(res, "Invalid bookmark ID", 400);
    }

    // Check ownership
    const existing = await Bookmark.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return notFound(res, "Bookmark not found");
    }

    await Bookmark.delete(id);

    return success(res, {}, "Bookmark deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/bookmarks/bulk
 */
const bulkDeleteBookmarks = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return error(res, "IDs array is required", 400);
    }

    // Validate all IDs
    for (const id of ids) {
      if (!isValidUUID(id)) {
        return error(res, `Invalid ID: ${id}`, 400);
      }
    }

    const deletedCount = await Bookmark.bulkDelete(ids, req.user.id);

    return success(
      res,
      { deleted: deletedCount },
      `${deletedCount} bookmarks deleted`,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/bookmarks/export
 */
const exportBookmarks = async (req, res, next) => {
  try {
    const format = (req.query.format || "json").toLowerCase();

    if (!["json", "csv", "pdf"].includes(format)) {
      return error(res, "Invalid format. Use json, csv, or pdf", 400);
    }

    const bookmarks = await Bookmark.findAllForExport(req.user.id);

    let data;
    let contentType = ExportService.getContentType(format);
    let filename = `bookmarks-${Date.now()}.${ExportService.getExtension(format)}`;

    switch (format) {
      case "json":
        data = ExportService.toJSON(bookmarks);
        break;
      case "csv":
        data = ExportService.toCSV(bookmarks);
        break;
      case "pdf":
        data = await ExportService.toPDF(bookmarks, req.user.email);
        break;
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    return res.send(data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getBookmarks,
  createBookmark,
  getBookmark,
  updateBookmark,
  deleteBookmark,
  bulkDeleteBookmarks,
  exportBookmarks,
};
