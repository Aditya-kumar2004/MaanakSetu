const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { pool } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const contactRoutes = require("./routes/contactRoutes");
const grievanceRoutes = require("./routes/grievanceRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const adminRoutes = require("./routes/adminRoutes");

function createJsonRateLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });
}

function createApp({ enableRateLimit = process.env.NODE_ENV !== "test" } = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());

  const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:8080")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  if (enableRateLimit) {
    app.use(
      "/api/auth/login",
      createJsonRateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 20,
        message: "Too many login attempts. Please try again in 15 minutes.",
      }),
    );
    app.use(
      "/api/admin",
      createJsonRateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 200,
        message: "Too many administrative requests. Please slow down briefly.",
      }),
    );
    app.use(
      "/api",
      createJsonRateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 500,
        message: "Too many requests from this IP. Please try again shortly.",
      }),
    );
  }

  // Root info endpoint
  app.get("/", (_req, res) => {
    res.json({
      success: true,
      message: "MaanakSetu Backend is Running!",
    });
  });

  // Real database liveness check
  app.get("/health", async (_req, res) => {
    try {
      const dbRes = await pool.query("SELECT 1 AS ok");
      return res.json({
        success: true,
        status: "healthy",
        database: dbRes.rows[0]?.ok === 1 ? "connected" : "unknown",
        timestamp: new Date().toISOString(),
      });
    } catch {
      return res.status(503).json({
        success: false,
        status: "unhealthy",
        database: "disconnected",
      });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/grievances", grievanceRoutes);
  app.use("/api/notices", noticeRoutes);
  app.use("/api/admin", adminRoutes);

  // Unknown API route handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    });
  });

  // Structured JSON error handler (never expose internal stack traces or secrets)
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON payload.",
      });
    }
    const status = err?.statusCode || 500;
    if (status >= 500) {
      console.error("[MaanakSetu Unhandled Error]", err);
    }
    return res.status(status).json({
      success: false,
      message: status < 500 && err?.message ? err.message : "Internal server error.",
    });
  });

  return app;
}

module.exports = { createApp };
