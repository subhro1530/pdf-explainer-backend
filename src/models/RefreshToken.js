const { query } = require("../config/database");

const RefreshToken = {
  /**
   * Create a new refresh token
   */
  async create(userId, token, expiresAt) {
    const result = await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, token, expiresAt],
    );
    return result.rows[0];
  },

  /**
   * Find by token
   */
  async findByToken(token) {
    const result = await query(
      `SELECT rt.*, u.id as user_id, u.email, u.role, u.status
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token = $1 AND rt.expires_at > NOW()`,
      [token],
    );
    return result.rows[0] || null;
  },

  /**
   * Delete by token
   */
  async delete(token) {
    await query("DELETE FROM refresh_tokens WHERE token = $1", [token]);
  },

  /**
   * Delete all tokens for a user
   */
  async deleteByUser(userId) {
    await query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
  },

  /**
   * Delete expired tokens
   */
  async deleteExpired() {
    await query("DELETE FROM refresh_tokens WHERE expires_at < NOW()");
  },
};

module.exports = RefreshToken;
