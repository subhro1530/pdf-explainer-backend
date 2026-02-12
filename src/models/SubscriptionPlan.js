const { query } = require("../config/database");

const SubscriptionPlan = {
  /**
   * Find plan by ID
   */
  async findById(id) {
    const result = await query(
      "SELECT * FROM subscription_plans WHERE id = $1",
      [id],
    );
    return result.rows[0] || null;
  },

  /**
   * Find plan by name
   */
  async findByName(name) {
    const result = await query(
      "SELECT * FROM subscription_plans WHERE name = $1",
      [name.toLowerCase()],
    );
    return result.rows[0] || null;
  },

  /**
   * Get all active plans
   */
  async findAllActive() {
    const result = await query(
      `SELECT * FROM subscription_plans 
       WHERE is_active = true 
       ORDER BY price_monthly ASC`,
    );
    return result.rows;
  },

  /**
   * Get all plans (including inactive)
   */
  async findAll() {
    const result = await query(
      "SELECT * FROM subscription_plans ORDER BY price_monthly ASC",
    );
    return result.rows;
  },

  /**
   * Get monthly request limit for a plan
   */
  async getRequestLimit(planName) {
    const result = await query(
      "SELECT monthly_request_limit FROM subscription_plans WHERE name = $1",
      [planName.toLowerCase()],
    );
    return result.rows[0]?.monthly_request_limit ?? 20; // Default to free tier limit
  },

  /**
   * Create a new plan
   */
  async create(planData) {
    const {
      name,
      displayName,
      description,
      priceMonthly = 0,
      priceYearly = 0,
      monthlyRequestLimit,
      features = [],
    } = planData;

    const result = await query(
      `INSERT INTO subscription_plans 
       (name, display_name, description, price_monthly, price_yearly, monthly_request_limit, features)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name.toLowerCase(),
        displayName,
        description,
        priceMonthly,
        priceYearly,
        monthlyRequestLimit,
        JSON.stringify(features),
      ],
    );

    return result.rows[0];
  },

  /**
   * Update a plan
   */
  async update(id, updates) {
    const allowedFields = [
      "display_name",
      "description",
      "price_monthly",
      "price_yearly",
      "monthly_request_limit",
      "features",
      "is_active",
    ];
    const fieldsToUpdate = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(updates)) {
      const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
      if (allowedFields.includes(snakeKey)) {
        fieldsToUpdate.push(`${snakeKey} = $${paramIndex}`);
        values.push(snakeKey === "features" ? JSON.stringify(value) : value);
        paramIndex++;
      }
    }

    if (fieldsToUpdate.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const result = await query(
      `UPDATE subscription_plans SET ${fieldsToUpdate.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );

    return result.rows[0] || null;
  },
};

module.exports = SubscriptionPlan;
