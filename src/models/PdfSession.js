const { query } = require("../config/database");

const PdfSession = {
  /**
   * Find session by ID
   */
  async findById(id) {
    const result = await query("SELECT * FROM pdf_sessions WHERE id = $1", [
      id,
    ]);
    return result.rows[0] || null;
  },

  /**
   * Find session by ID and user ID
   */
  async findByIdAndUser(id, userId) {
    const result = await query(
      "SELECT * FROM pdf_sessions WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    return result.rows[0] || null;
  },

  /**
   * Find session by PDF hash and user ID
   */
  async findByHashAndUser(pdfHash, userId) {
    const result = await query(
      "SELECT * FROM pdf_sessions WHERE pdf_hash = $1 AND user_id = $2",
      [pdfHash, userId],
    );
    return result.rows[0] || null;
  },

  /**
   * Create a new session
   */
  async create(sessionData) {
    const {
      userId,
      pdfName,
      pdfHash,
      pageCount = null,
      fileSizeBytes = null,
    } = sessionData;

    const result = await query(
      `INSERT INTO pdf_sessions 
       (user_id, pdf_name, pdf_hash, page_count, file_size_bytes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, pdfName, pdfHash, pageCount, fileSizeBytes],
    );

    return result.rows[0];
  },

  /**
   * Update session
   */
  async update(id, updates) {
    const allowedFields = [
      "pdf_name",
      "page_count",
      "file_size_bytes",
      "ocr_completed",
      "last_accessed_at",
    ];
    const fieldsToUpdate = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(updates)) {
      const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
      if (allowedFields.includes(snakeKey)) {
        fieldsToUpdate.push(`${snakeKey} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    if (fieldsToUpdate.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const result = await query(
      `UPDATE pdf_sessions SET ${fieldsToUpdate.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );

    return result.rows[0] || null;
  },

  /**
   * Update last accessed timestamp
   */
  async updateLastAccessed(id) {
    await query(
      "UPDATE pdf_sessions SET last_accessed_at = NOW() WHERE id = $1",
      [id],
    );
  },

  /**
   * Delete session
   */
  async delete(id) {
    const result = await query(
      "DELETE FROM pdf_sessions WHERE id = $1 RETURNING id",
      [id],
    );
    return result.rowCount > 0;
  },

  /**
   * Find all sessions for a user
   */
  async findByUser({ userId, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      "SELECT COUNT(*) FROM pdf_sessions WHERE user_id = $1",
      [userId],
    );
    const total = parseInt(countResult.rows[0].count);

    // Get sessions
    const result = await query(
      `SELECT * FROM pdf_sessions 
       WHERE user_id = $1
       ORDER BY last_accessed_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    );

    return {
      sessions: result.rows,
      total,
    };
  },

  /**
   * Count sessions for a user
   */
  async countByUser(userId) {
    const result = await query(
      "SELECT COUNT(*) FROM pdf_sessions WHERE user_id = $1",
      [userId],
    );
    return parseInt(result.rows[0].count);
  },
};

module.exports = PdfSession;
