const { query } = require("../config/database");

const Feedback = {
  /**
   * Find by ID
   */
  async findById(id) {
    const result = await query("SELECT * FROM feedback WHERE id = $1", [id]);
    return result.rows[0] || null;
  },

  /**
   * Create new feedback
   */
  async create(data) {
    const {
      userId = null,
      explanationId = null,
      rating = null,
      feedbackType = null,
      comment = null,
    } = data;

    const result = await query(
      `INSERT INTO feedback 
       (user_id, explanation_id, rating, feedback_type, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, explanationId, rating, feedbackType, comment],
    );

    return result.rows[0];
  },

  /**
   * Find all feedback with pagination and filters
   */
  async findAll({ page = 1, limit = 20, rating, feedbackType }) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (rating) {
      conditions.push(`rating = $${paramIndex}`);
      values.push(rating);
      paramIndex++;
    }

    if (feedbackType) {
      conditions.push(`feedback_type = $${paramIndex}`);
      values.push(feedbackType);
      paramIndex++;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM feedback ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get feedback with user info
    values.push(limit, offset);
    const result = await query(
      `SELECT f.*, u.email as user_email, u.full_name as user_name
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       ${whereClause}
       ORDER BY f.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      feedback: result.rows,
      total,
    };
  },

  /**
   * Get average rating
   */
  async getAverageRating() {
    const result = await query(
      "SELECT AVG(rating)::DECIMAL(3,2) as average, COUNT(*) as count FROM feedback WHERE rating IS NOT NULL",
    );
    return {
      average: parseFloat(result.rows[0].average) || 0,
      count: parseInt(result.rows[0].count),
    };
  },

  /**
   * Get rating distribution
   */
  async getRatingDistribution() {
    const result = await query(
      `SELECT rating, COUNT(*) as count 
       FROM feedback 
       WHERE rating IS NOT NULL
       GROUP BY rating 
       ORDER BY rating`,
    );

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    result.rows.forEach((row) => {
      distribution[row.rating] = parseInt(row.count);
    });
    return distribution;
  },
};

module.exports = Feedback;
