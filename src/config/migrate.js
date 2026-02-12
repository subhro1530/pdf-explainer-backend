// Load environment variables first
require("dotenv").config();

// Force IPv4 for stable connections
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const { query, getPool, initializePool } = require("./database");

const migrate = async () => {
  console.log("Starting database migration...");

  // Initialize the database pool first
  const pool = await initializePool();

  try {
    // Users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(100),
        role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned', 'pending')),
        subscription_tier VARCHAR(20) DEFAULT 'free' CHECK (subscription_tier IN ('free', 'starter', 'pro', 'enterprise')),
        subscription_start_date TIMESTAMP,
        subscription_end_date TIMESTAMP,
        monthly_request_count INTEGER DEFAULT 0,
        total_request_count INTEGER DEFAULT 0,
        last_request_reset TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        avatar_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP,
        email_verified BOOLEAN DEFAULT FALSE,
        verification_token VARCHAR(255),
        reset_password_token VARCHAR(255),
        reset_password_expires TIMESTAMP
      );
    `);
    console.log("✓ Users table created");

    // Create indexes for users
    await query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`);
    await query(
      `CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_users_subscription ON users(subscription_tier);`,
    );
    console.log("✓ Users indexes created");

    // Subscription plans table
    await query(`
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(50) UNIQUE NOT NULL,
        display_name VARCHAR(100) NOT NULL,
        description TEXT,
        price_monthly DECIMAL(10, 2) DEFAULT 0,
        price_yearly DECIMAL(10, 2) DEFAULT 0,
        monthly_request_limit INTEGER NOT NULL,
        features JSONB DEFAULT '[]',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Subscription plans table created");

    // Bookmarks table
    await query(`
      CREATE TABLE IF NOT EXISTS bookmarks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        highlighted_text TEXT NOT NULL,
        explanation TEXT NOT NULL,
        page_number INTEGER,
        pdf_name VARCHAR(255),
        pdf_hash VARCHAR(64),
        difficulty_mode VARCHAR(20) DEFAULT 'moderate',
        tags JSONB DEFAULT '[]',
        is_favorite BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Bookmarks table created");

    // Create indexes for bookmarks
    await query(
      `CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_bookmarks_pdf ON bookmarks(pdf_hash);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_bookmarks_favorite ON bookmarks(user_id, is_favorite);`,
    );
    console.log("✓ Bookmarks indexes created");

    // Usage logs table
    await query(`
      CREATE TABLE IF NOT EXISTS usage_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        action_type VARCHAR(50) NOT NULL,
        request_details JSONB,
        tokens_used INTEGER DEFAULT 0,
        response_time_ms INTEGER,
        success BOOLEAN DEFAULT TRUE,
        error_message TEXT,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Usage logs table created");

    // Create indexes for usage_logs
    await query(
      `CREATE INDEX IF NOT EXISTS idx_usage_user ON usage_logs(user_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_usage_date ON usage_logs(created_at);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_usage_action ON usage_logs(action_type);`,
    );
    console.log("✓ Usage logs indexes created");

    // PDF sessions table
    await query(`
      CREATE TABLE IF NOT EXISTS pdf_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        pdf_name VARCHAR(255),
        pdf_hash VARCHAR(64),
        page_count INTEGER,
        file_size_bytes BIGINT,
        ocr_completed BOOLEAN DEFAULT FALSE,
        last_accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ PDF sessions table created");

    // Create indexes for pdf_sessions
    await query(
      `CREATE INDEX IF NOT EXISTS idx_pdf_user ON pdf_sessions(user_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_pdf_hash ON pdf_sessions(pdf_hash);`,
    );
    console.log("✓ PDF sessions indexes created");

    // Explanation history table
    await query(`
      CREATE TABLE IF NOT EXISTS explanation_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        pdf_session_id UUID REFERENCES pdf_sessions(id) ON DELETE SET NULL,
        highlighted_text TEXT NOT NULL,
        surrounding_context TEXT,
        explanation TEXT NOT NULL,
        difficulty_mode VARCHAR(20),
        page_number INTEGER,
        tokens_used INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Explanation history table created");

    // Create indexes for explanation_history
    await query(
      `CREATE INDEX IF NOT EXISTS idx_history_user ON explanation_history(user_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_history_session ON explanation_history(pdf_session_id);`,
    );
    console.log("✓ Explanation history indexes created");

    // Feedback table
    await query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        explanation_id UUID REFERENCES explanation_history(id) ON DELETE SET NULL,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        feedback_type VARCHAR(50),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Feedback table created");

    // Admin logs table
    await query(`
      CREATE TABLE IF NOT EXISTS admin_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(100) NOT NULL,
        target_user_id UUID,
        details JSONB,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Admin logs table created");

    // Create indexes for admin_logs
    await query(
      `CREATE INDEX IF NOT EXISTS idx_admin_logs_admin ON admin_logs(admin_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_admin_logs_date ON admin_logs(created_at);`,
    );
    console.log("✓ Admin logs indexes created");

    // Refresh tokens table
    await query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(500) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✓ Refresh tokens table created");

    await query(
      `CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);`,
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);`,
    );
    console.log("✓ Refresh tokens indexes created");

    console.log("\n✅ Database migration completed successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    console.error("Full error:", error);
    throw error;
  } finally {
    await pool.end();
  }
};

// Run migration if called directly
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrate;
