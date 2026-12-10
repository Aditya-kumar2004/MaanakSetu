const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Authorization token required." });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token." });
  }
}

function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Ignore expired/invalid optional token on public submission endpoints
    }
  }
  return next();
}

function requireRole(...allowedRoles) {
  const allowedSet = new Set(allowedRoles.map((r) => String(r).trim().toUpperCase()));

  return async (req, res, next) => {
    if (!req.user?.userId) {
      return res.status(401).json({ success: false, message: "Authorization token required." });
    }

    const tokenRole = String(req.user.role || "").trim().toUpperCase();
    if (!allowedSet.has(tokenRole)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: insufficient role permissions.",
      });
    }

    try {
      const result = await pool.query(
        "SELECT role_name, account_status FROM users WHERE id = $1 LIMIT 1",
        [req.user.userId],
      );
      const dbUser = result.rows[0];
      if (!dbUser) {
        return res.status(401).json({ success: false, message: "Account not found." });
      }
      if (dbUser.account_status === "SUSPENDED") {
        return res.status(403).json({
          success: false,
          message: "This account has been suspended. Contact the administrator.",
        });
      }
      const dbRole = String(dbUser.role_name || "").trim().toUpperCase();
      if (!allowedSet.has(dbRole)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: insufficient role permissions.",
        });
      }
      req.user.role = dbRole;
      return next();
    } catch (error) {
      console.error("Role verification error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not verify user permissions.",
      });
    }
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };
