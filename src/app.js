const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const bookmarkRoutes = require("./routes/bookmarks");
const subscriptionRoutes = require("./routes/subscriptions");
const explainRoutes = require("./routes/explain");
const pdfRoutes = require("./routes/pdf");
const feedbackRoutes = require("./routes/feedback");
const adminRoutes = require("./routes/admin");

// Import middleware
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");

// Create Express app
const app = express();

// Trust proxy for rate limiting behind reverse proxy
app.set("trust proxy", 1);

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }),
);

// CORS configuration
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      process.env.FRONTEND_URL,
      process.env.FRONTEND_URL?.replace(/\/$/, ""), // Remove trailing slash
      "http://localhost:3000",
      "http://localhost:5173",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:5173",
      "https://pdfexplainer-ssaha.vercel.app",
    ].filter(Boolean);

    // Check if origin matches any allowed origin (with or without trailing slash)
    const normalizedOrigin = origin.replace(/\/$/, "");
    const isAllowed = allowedOrigins.some(
      (allowed) => allowed.replace(/\/$/, "") === normalizedOrigin,
    );

    if (isAllowed || process.env.NODE_ENV === "development") {
      callback(null, true);
    } else {
      console.log("CORS blocked origin:", origin);
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};
app.use(cors(corsOptions));

// Request logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
}

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    ok: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// API routes (with /api prefix)
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/explain", explainRoutes);
app.use("/api/pdf", pdfRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/admin", adminRoutes);

// Also mount routes without /api prefix for flexibility
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/bookmarks", bookmarkRoutes);
app.use("/subscriptions", subscriptionRoutes);
app.use("/explain", explainRoutes);
app.use("/pdf", pdfRoutes);
app.use("/feedback", feedbackRoutes);
app.use("/admin", adminRoutes);

// Health check endpoints
app.get("/health", (req, res) => {
  res.status(200).json({
    ok: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "PDF Explainer API",
    version: "1.0.0",
    documentation: "/api/health",
  });
});

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

module.exports = app;
