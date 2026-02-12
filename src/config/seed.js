// Load environment variables first
require("dotenv").config();

const { query, pool } = require("./database");

const seed = async () => {
  console.log("Starting database seeding...");

  try {
    // Check if subscription plans already exist
    const existingPlans = await query(
      "SELECT COUNT(*) FROM subscription_plans",
    );

    if (parseInt(existingPlans.rows[0].count) === 0) {
      // Seed subscription plans - Pricing in INR (₹)
      // Free: 10 pages, Starter: ₹199 for 50 pages, Pro: ₹299 for 100 pages
      // Admins automatically get enterprise (unlimited) access
      await query(`
        INSERT INTO subscription_plans (name, display_name, description, price_monthly, price_yearly, monthly_request_limit, features) VALUES
        ('free', 'Free', 'Get started with basic access', 0, 0, 10, '["10 pages/month", "Basic AI explanations", "1 PDF at a time", "Standard processing"]'),
        ('starter', 'Starter', 'For regular learners', 199, 1999, 50, '["50 pages/month", "Advanced AI explanations", "Unlimited bookmarks", "Priority processing", "Email support"]'),
        ('pro', 'Professional', 'For power users and students', 299, 2999, 100, '["100 pages/month", "Advanced AI explanations", "Unlimited bookmarks", "Priority processing", "Export to PDF/CSV", "Custom difficulty modes", "Priority email support"]'),
        ('enterprise', 'Enterprise', 'Admin access - unlimited everything', 0, 0, -1, '["Unlimited pages", "All features unlocked", "Admin dashboard access", "User management", "Analytics", "API access"]')
        ON CONFLICT (name) DO NOTHING;
      `);
      console.log("✓ Subscription plans seeded (INR pricing)");
    } else {
      console.log("✓ Subscription plans already exist, skipping...");
    }

    console.log("\n✅ Database seeding completed successfully!");
  } catch (error) {
    console.error("❌ Seeding failed:", error.message);
    throw error;
  } finally {
    await pool.end();
  }
};

// Run seeding if called directly
if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = seed;
