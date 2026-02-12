const { query } = require("../config/database");

const Bookmark = {
  /**
   * Find bookmark by ID
   */
  async findById(id) {
    const result = await query("SELECT * FROM bookmarks WHERE id = $1", [id]);
    return result.rows[0] || null;
  },

  /**
   * Find bookmark by ID and user ID (for ownership check)
   */
  async findByIdAndUser(id, userId) {
    const result = await query(
      "SELECT * FROM bookmarks WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    return result.rows[0] || null;
  },

  /**
   * Create a new bookmark
   */
  async create(bookmarkData) {
    const {
      userId,
      highlightedText,
      explanation,
      pageNumber = null,
      pdfName = null,
      pdfHash = null,
      difficultyMode = "moderate",
      tags = [],
    } = bookmarkData;

    const result = await query(
      `INSERT INTO bookmarks 
       (user_id, highlighted_text, explanation, page_number, pdf_name, pdf_hash, difficulty_mode, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        highlightedText,
        explanation,
        pageNumber,
        pdfName,
        pdfHash,
        difficultyMode,
        JSON.stringify(tags),
      ],
    );

    return result.rows[0];
  },

  /**
   * Update bookmark
   */
  async update(id, updates) {
    const allowedFields = ["tags", "is_favorite"];
    const fieldsToUpdate = [];
    const values = [];
    let paramIndex = 1;

    if (updates.tags !== undefined) {
      fieldsToUpdate.push(`tags = $${paramIndex}`);
      values.push(JSON.stringify(updates.tags));
      paramIndex++;
    }

    if (updates.isFavorite !== undefined) {
      fieldsToUpdate.push(`is_favorite = $${paramIndex}`);
      values.push(updates.isFavorite);
      paramIndex++;
    }

    if (fieldsToUpdate.length === 0) {
      return this.findById(id);
    }

    fieldsToUpdate.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE bookmarks SET ${fieldsToUpdate.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );

    return result.rows[0] || null;
  },

  /**
   * Delete bookmark
   */
  async delete(id) {
    const result = await query(
      "DELETE FROM bookmarks WHERE id = $1 RETURNING id",
      [id],
    );
    return result.rowCount > 0;
  },

  /**
   * Delete bookmarks by user ID
   */
  async deleteByUser(userId) {
    const result = await query("DELETE FROM bookmarks WHERE user_id = $1", [
      userId,
    ]);
    return result.rowCount;
  },

  /**
   * Bulk delete bookmarks
   */
  async bulkDelete(ids, userId) {
    const result = await query(
      "DELETE FROM bookmarks WHERE id = ANY($1) AND user_id = $2 RETURNING id",
      [ids, userId],
    );
    return result.rowCount;
  },

  /**
   * Find all bookmarks for a user with pagination and filters
   */
  async findByUser({
    userId,
    page = 1,
    limit = 20,
    pdfHash,
    favorite,
    search,
  }) {
    const conditions = ["user_id = $1"];
    const values = [userId];
    let paramIndex = 2;

    if (pdfHash) {
      conditions.push(`pdf_hash = $${paramIndex}`);
      values.push(pdfHash);
      paramIndex++;
    }

    if (favorite !== undefined && favorite !== null) {
      conditions.push(`is_favorite = $${paramIndex}`);
      values.push(favorite);
      paramIndex++;
    }

    if (search) {
      conditions.push(
        `(highlighted_text ILIKE $${paramIndex} OR explanation ILIKE $${paramIndex})`,
      );
      values.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM bookmarks ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get bookmarks
    values.push(limit, offset);
    const result = await query(
      `SELECT * FROM bookmarks ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      bookmarks: result.rows,
      total,
    };
  },

  /**
   * Count bookmarks for a user
   */
  async countByUser(userId) {
    const result = await query(
      "SELECT COUNT(*) FROM bookmarks WHERE user_id = $1",
      [userId],
    );
    return parseInt(result.rows[0].count);
  },

  /**
   * Get all bookmarks for export
   */
  async findAllForExport(userId) {
    const result = await query(
      `SELECT highlighted_text, explanation, page_number, pdf_name, 
              difficulty_mode, tags, is_favorite, created_at
       FROM bookmarks 
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId],
    );
    return result.rows;
  },
};

module.exports = Bookmark;
