// Load environment variables first
require("dotenv").config();

// Force IPv4 DNS resolution (fixes connectivity issues with some hosts)
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const app = require("./app");
const { initializePool, getPool } = require("./config/database");

const PORT = process.env.PORT || 5000;

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  try {
    // Close database pool
    const pool = await getPool();
    if (pool) {
      await pool.end();
      console.log("Database pool closed");
    }

    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Test database connection with retries
const testDatabaseConnection = async () => {
  const maxRetries = 3;
  const retryDelay = 5000; // 5 seconds between retries

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 Database connection attempt ${attempt}/${maxRetries}...`);
      const pool = await initializePool();
      const client = await pool.connect();
      await client.query("SELECT 1"); // Simple query to verify connection
      client.release();
      console.log("✅ Database connected successfully");
      return true;
    } catch (err) {
      console.error(
        `   Connection attempt ${attempt} failed: ${err.message || err}`,
      );
      if (err.code) console.error(`   Error code: ${err.code}`);

      if (attempt < maxRetries) {
        console.log(`   Retrying in ${retryDelay / 1000} seconds...`);
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      }
    }
  }

  console.error("⚠️  Could not connect to database after all retries");
  console.error("   The server will continue running and retry on requests");
  return false;
};

// Start server
const startServer = async () => {
  // Start HTTP server immediately (don't wait for DB)
  const server = app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                  PDF EXPLAINER API                          ║
╠════════════════════════════════════════════════════════════╣
║  Server running on port ${PORT.toString().padEnd(35)}║
║  Environment: ${(process.env.NODE_ENV || "development").padEnd(43)}║
║  Health check: http://localhost:${PORT}/api/health             ║
╚════════════════════════════════════════════════════════════╝
    `);
  });

  // Test database connection in background (non-blocking)
  console.log("🔌 Testing database connection (Neon may need to wake up)...");
  testDatabaseConnection();
};

startServer();
