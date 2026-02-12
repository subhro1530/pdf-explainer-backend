const { Pool } = require("pg");
const dns = require("dns");
const net = require("net");

// Force IPv4 first
dns.setDefaultResultOrder("ipv4first");

// Parse PostgreSQL connection string
const parseConnectionString = (url) => {
  const regex = /postgresql:\/\/([^:]+):([^@]+)@([^/:]+)(?::(\d+))?\/([^?]+)/;
  const match = url.match(regex);
  if (!match) return null;
  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: parseInt(match[4] || "5432"),
    database: match[5],
  };
};

// Find a working IP from DNS records
const findWorkingIP = async (hostname, port, timeout = 5000) => {
  return new Promise((resolve) => {
    dns.resolve4(hostname, (err, addresses) => {
      if (err || !addresses.length) {
        resolve(null);
        return;
      }

      let found = false;
      let completed = 0;

      addresses.forEach((ip) => {
        const socket = net.createConnection({ host: ip, port, timeout }, () => {
          if (!found) {
            found = true;
            socket.end();
            resolve(ip);
          } else {
            socket.destroy();
          }
        });

        socket.on("error", () => {
          completed++;
          if (completed === addresses.length && !found) {
            resolve(null);
          }
        });

        socket.on("timeout", () => {
          socket.destroy();
          completed++;
          if (completed === addresses.length && !found) {
            resolve(null);
          }
        });
      });

      // Fallback timeout
      setTimeout(() => {
        if (!found) resolve(addresses[0]);
      }, timeout + 1000);
    });
  });
};

// Create pool configuration
const createPoolConfig = async () => {
  const connectionString = process.env.DATABASE_URL || "";
  const parsed = parseConnectionString(connectionString);

  if (!parsed) {
    console.error("❌ Invalid DATABASE_URL format");
    return { connectionString };
  }

  console.log("🔗 Database host:", parsed.host);

  // Find a working IP
  const workingIP = await findWorkingIP(parsed.host, parsed.port);

  if (workingIP) {
    console.log("✅ Found working IP:", workingIP);
    return {
      host: workingIP,
      port: parsed.port,
      database: parsed.database,
      user: parsed.user,
      password: parsed.password,
      ssl: {
        rejectUnauthorized: false,
        servername: parsed.host, // Use original hostname for SSL cert validation
      },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 30000,
    };
  }

  // Fallback to connection string
  console.log("⚠️ Could not find working IP, using connection string directly");
  let cleanUrl = connectionString
    .replace(/[&?]channel_binding=require/g, "")
    .replace(/&&/g, "&")
    .replace(/[?&]$/g, "");

  return {
    connectionString: cleanUrl,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 60000,
  };
};

// Initialize pool
let pool = null;

const initializePool = async () => {
  const config = await createPoolConfig();
  pool = new Pool(config);

  pool.on("connect", () => {
    console.log("📦 New client connected to PostgreSQL");
  });

  pool.on("error", (err) => {
    console.error("Unexpected error on idle client:", err.message);
  });

  return pool;
};

// Lazy initialization wrapper
const getPool = async () => {
  if (!pool) {
    await initializePool();
  }
  return pool;
};

// Helper function for queries
const query = async (text, params) => {
  const p = await getPool();
  const start = Date.now();
  try {
    const result = await p.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === "development") {
      console.log("Executed query", {
        text: text.substring(0, 100),
        duration,
        rows: result.rowCount,
      });
    }
    return result;
  } catch (error) {
    console.error("Database query error:", error.message);
    throw error;
  }
};

// Get a client from the pool for transactions
const getClient = async () => {
  const p = await getPool();
  const client = await p.connect();
  const originalQuery = client.query.bind(client);
  const originalRelease = client.release.bind(client);

  // Set a timeout to auto-release
  const timeout = setTimeout(() => {
    console.error("Client has been checked out for too long");
    client.release();
  }, 30000);

  client.release = () => {
    clearTimeout(timeout);
    originalRelease();
  };

  client.query = (...args) => {
    return originalQuery(...args);
  };

  return client;
};

module.exports = {
  get pool() {
    return pool;
  },
  getPool,
  initializePool,
  query,
  getClient,
};
