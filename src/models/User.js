const { query } = require("../config/database");
const { sanitizeUser } = require("../utils/helpers");

const User = {
  /**
   * Find user by ID
   */
  async findById(id) {
    const result = await query("SELECT * FROM users WHERE id = $1", [id]);
    return result.rows[0] || null;
  },

  /**
   * Find user by email
   */
  async findByEmail(email) {
    const result = await query("SELECT * FROM users WHERE email = $1", [
      email.toLowerCase(),
    ]);
    return result.rows[0] || null;
  },

  /**
   * Find user by verification token
   */
  async findByVerificationToken(token) {
    const result = await query(
      "SELECT * FROM users WHERE verification_token = $1",
      [token],
    );
    return result.rows[0] || null;
  },

  /**
   * Find user by reset password token
   */
  async findByResetToken(token) {
    const result = await query(
      "SELECT * FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()",
      [token],
    );
    return result.rows[0] || null;
  },

  /**
   * Create a new user
   */
  async create(userData) {
    const {
      email,
      passwordHash,
      fullName = null,
      role = "user",
      verificationToken = null,
    } = userData;

    const result = await query(
      `INSERT INTO users (email, password_hash, full_name, role, verification_token)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [email.toLowerCase(), passwordHash, fullName, role, verificationToken],
    );

    return sanitizeUser(result.rows[0]);
  },

  /**
   * Update user by ID
   */
  async update(id, updates) {
    const allowedFields = [
      "full_name",
      "avatar_url",
      "status",
      "role",
      "subscription_tier",
      "subscription_start_date",
      "subscription_end_date",
      "monthly_request_count",
      "total_request_count",
      "last_request_reset",
      "last_login_at",
      "email_verified",
      "verification_token",
      "reset_password_token",
      "reset_password_expires",
      "password_hash",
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

    fieldsToUpdate.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE users SET ${fieldsToUpdate.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );

    return result.rows[0] || null;
  },

  /**
   * Update last login timestamp
   */
  async updateLastLogin(id) {
    await query("UPDATE users SET last_login_at = NOW() WHERE id = $1", [id]);
  },

  /**
   * Increment request count
   */
  async incrementRequestCount(id) {
    const result = await query(
      `UPDATE users 
       SET monthly_request_count = monthly_request_count + 1,
           total_request_count = total_request_count + 1,
           updated_at = NOW()
       WHERE id = $1
       RETURNING monthly_request_count, total_request_count`,
      [id],
    );
    return result.rows[0];
  },

  /**
   * Reset monthly request count
   */
  async resetMonthlyCount(id) {
    await query(
      `UPDATE users 
       SET monthly_request_count = 0, 
           last_request_reset = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [id],
    );
  },

  /**
   * Delete user by ID
   */
  async delete(id) {
    const result = await query("DELETE FROM users WHERE id = $1 RETURNING id", [
      id,
    ]);
    return result.rowCount > 0;
  },

  /**
   * Get all users with pagination and filters
   */
  async findAll({
    page = 1,
    limit = 20,
    role,
    status,
    search,
    sortBy = "created_at",
    order = "desc",
  }) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (role) {
      conditions.push(`role = $${paramIndex}`);
      values.push(role);
      paramIndex++;
    }

    if (status) {
      conditions.push(`status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    if (search) {
      conditions.push(
        `(email ILIKE $${paramIndex} OR full_name ILIKE $${paramIndex})`,
      );
      values.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Validate sort column
    const validSortColumns = [
      "created_at",
      "email",
      "full_name",
      "last_login_at",
    ];
    const sortColumn = validSortColumns.includes(sortBy)
      ? sortBy
      : "created_at";
    const sortOrder = order.toLowerCase() === "asc" ? "ASC" : "DESC";

    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM users ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get users
    values.push(limit, offset);
    const result = await query(
      `SELECT id, email, full_name, role, status, subscription_tier, 
              monthly_request_count, total_request_count, created_at, 
              last_login_at, email_verified, avatar_url
       FROM users ${whereClause}
       ORDER BY ${sortColumn} ${sortOrder}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      users: result.rows,
      total,
    };
  },

  /**
   * Get user count by subscription tier
   */
  async countBySubscription() {
    const result = await query(
      `SELECT subscription_tier, COUNT(*) as count 
       FROM users 
       GROUP BY subscription_tier`,
    );

    const counts = {};
    result.rows.forEach((row) => {
      counts[row.subscription_tier] = parseInt(row.count);
    });
    return counts;
  },

  /**
   * Get user count by status
   */
  async countByStatus() {
    const result = await query(
      `SELECT status, COUNT(*) as count 
       FROM users 
       GROUP BY status`,
    );

    const counts = {};
    result.rows.forEach((row) => {
      counts[row.status] = parseInt(row.count);
    });
    return counts;
  },

  /**
   * Get new users count for a date range
   */
  async countNewUsers(startDate, endDate) {
    const result = await query(
      `SELECT COUNT(*) FROM users 
       WHERE created_at >= $1 AND created_at < $2`,
      [startDate, endDate],
    );
    return parseInt(result.rows[0].count);
  },
};

module.exports = User;
