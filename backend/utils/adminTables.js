const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

const ADMIN_TABLES_SQL = fs.readFileSync(
  path.resolve(__dirname, "../sql/admin_schema.sql"),
  "utf8",
);

let ensurePromise = null;

/**
 * Initialize Admin Dashboard schema extensions (CONTROLLER role, user flags,
 * test_centres, staff_profiles, immutable audit_logs, grievance_updates, and notices).
 */
async function ensureAdminTables() {
  if (!ensurePromise) {
    ensurePromise = pool.query(ADMIN_TABLES_SQL).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

module.exports = {
  ensureAdminTables,
  ADMIN_TABLES_SQL,
};
