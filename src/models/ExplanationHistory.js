const { query } = require("../config/database");

const ExplanationHistory = {
  /**
   * Find by ID
   */
  async findById(id) {
    const result = await query(
      "SELECT * FROM explanation_history WHERE id = $1",
      [id],
    );
    return result.rows[0] || null;
  },

  /**
   * Create a new explanation record
   */
  async create(data) {
    const {
      userId,
      pdfSessionId = null,
      highlightedText,
      surroundingContext = null,
      explanation,
      difficultyMode = "moderate",
      pageNumber = null,
      tokensUsed = 0,
    } = data;

    const result = await query(
      `INSERT INTO explanation_history 
       (user_id, pdf_session_id, highlighted_text, surrounding_context, explanation, difficulty_mode, page_number, tokens_used)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        userId,
        pdfSessionId,
        highlightedText,
        surroundingContext,
        explanation,
        difficultyMode,
        pageNumber,
        tokensUsed,
      ],
    );

    return result.rows[0];
  },

  /**
   * Find all explanations for a user with pagination
   */
  async findByUser({ userId, page = 1, limit = 20, pdfSessionId }) {
    const conditions = ["user_id = $1"];
    const values = [userId];
    let paramIndex = 2;

    if (pdfSessionId) {
      conditions.push(`pdf_session_id = $${paramIndex}`);
      values.push(pdfSessionId);
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM explanation_history ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get history
    values.push(limit, offset);
    const result = await query(
      `SELECT * FROM explanation_history ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      history: result.rows,
      total,
    };
  },

  /**
   * Count explanations for a user
   */
  async countByUser(userId) {
    const result = await query(
      "SELECT COUNT(*) FROM explanation_history WHERE user_id = $1",
      [userId],
    );
    return parseInt(result.rows[0].count);
  },

  /**
   * Delete by user ID
   */
  async deleteByUser(userId) {
    const result = await query(
      "DELETE FROM explanation_history WHERE user_id = $1",
      [userId],
    );
    return result.rowCount;
  },
};

module.exports = ExplanationHistory;
