const { query } = require("../config/database");

const AdminLog = {
  /**
   * Create a new admin log entry
   */
  async create(logData) {
    const {
      adminId,
      action,
      targetUserId = null,
      details = null,
      ipAddress = null,
    } = logData;

    const result = await query(
      `INSERT INTO admin_logs 
       (admin_id, action, target_user_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        adminId,
        action,
        targetUserId,
        details ? JSON.stringify(details) : null,
        ipAddress,
      ],
    );

    return result.rows[0];
  },

  /**
   * Find all logs with pagination
   */
  async findAll({ page = 1, limit = 50, adminId, action }) {
    const conditions = [];
    const values = [];
    let paramIndex = 1;

    if (adminId) {
      conditions.push(`admin_id = $${paramIndex}`);
      values.push(adminId);
      paramIndex++;
    }

    if (action) {
      conditions.push(`action ILIKE $${paramIndex}`);
      values.push(`%${action}%`);
      paramIndex++;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM admin_logs ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get logs with admin info
    values.push(limit, offset);
    const result = await query(
      `SELECT al.*, u.email as admin_email, u.full_name as admin_name,
              tu.email as target_email, tu.full_name as target_name
       FROM admin_logs al
       LEFT JOIN users u ON al.admin_id = u.id
       LEFT JOIN users tu ON al.target_user_id = tu.id
       ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      logs: result.rows,
      total,
    };
  },

  /**
   * Get recent logs for an admin
   */
  async findByAdmin(adminId, limit = 20) {
    const result = await query(
      `SELECT * FROM admin_logs 
       WHERE admin_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [adminId, limit],
    );
    return result.rows;
  },
};

module.exports = AdminLog;
