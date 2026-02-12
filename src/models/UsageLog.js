const { query } = require("../config/database");

const UsageLog = {
  /**
   * Create a new usage log
   */
  async create(logData) {
    const {
      userId = null,
      actionType,
      requestDetails = null,
      tokensUsed = 0,
      responseTimeMs = null,
      success = true,
      errorMessage = null,
      ipAddress = null,
      userAgent = null,
    } = logData;

    const result = await query(
      `INSERT INTO usage_logs 
       (user_id, action_type, request_details, tokens_used, response_time_ms, success, error_message, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        userId,
        actionType,
        requestDetails ? JSON.stringify(requestDetails) : null,
        tokensUsed,
        responseTimeMs,
        success,
        errorMessage,
        ipAddress,
        userAgent,
      ],
    );

    return result.rows[0];
  },

  /**
   * Find logs by user ID with pagination
   */
  async findByUser({ userId, page = 1, limit = 20, actionType }) {
    const conditions = ["user_id = $1"];
    const values = [userId];
    let paramIndex = 2;

    if (actionType) {
      conditions.push(`action_type = $${paramIndex}`);
      values.push(actionType);
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM usage_logs ${whereClause}`,
      values,
    );
    const total = parseInt(countResult.rows[0].count);

    // Get logs
    values.push(limit, offset);
    const result = await query(
      `SELECT * FROM usage_logs ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      values,
    );

    return {
      logs: result.rows,
      total,
    };
  },

  /**
   * Get usage stats for date range
   */
  async getStats({ startDate, endDate, groupBy = "day" }) {
    let dateFormat;
    switch (groupBy) {
      case "week":
        dateFormat = "YYYY-WW";
        break;
      case "month":
        dateFormat = "YYYY-MM";
        break;
      default:
        dateFormat = "YYYY-MM-DD";
    }

    const result = await query(
      `SELECT 
         TO_CHAR(created_at, '${dateFormat}') as period,
         COUNT(*) as total_requests,
         COUNT(DISTINCT user_id) as unique_users,
         SUM(tokens_used) as total_tokens,
         AVG(response_time_ms)::INTEGER as avg_response_time,
         COUNT(*) FILTER (WHERE success = true) as successful_requests,
         COUNT(*) FILTER (WHERE success = false) as failed_requests
       FROM usage_logs
       WHERE created_at >= $1 AND created_at < $2
       GROUP BY TO_CHAR(created_at, '${dateFormat}')
       ORDER BY period`,
      [startDate, endDate],
    );

    return result.rows;
  },

  /**
   * Get total requests for today
   */
  async getTodayCount() {
    const result = await query(
      `SELECT COUNT(*) FROM usage_logs 
       WHERE created_at >= CURRENT_DATE`,
    );
    return parseInt(result.rows[0].count);
  },

  /**
   * Get total requests for all time
   */
  async getTotalCount() {
    const result = await query("SELECT COUNT(*) FROM usage_logs");
    return parseInt(result.rows[0].count);
  },

  /**
   * Get requests count by action type
   */
  async getCountByAction(startDate, endDate) {
    const result = await query(
      `SELECT action_type, COUNT(*) as count
       FROM usage_logs
       WHERE created_at >= $1 AND created_at < $2
       GROUP BY action_type`,
      [startDate, endDate],
    );

    const counts = {};
    result.rows.forEach((row) => {
      counts[row.action_type] = parseInt(row.count);
    });
    return counts;
  },
};

module.exports = UsageLog;
