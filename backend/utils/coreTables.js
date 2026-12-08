const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

const CORE_TABLES_SQL = fs.readFileSync(
  path.resolve(__dirname, "../sql/core_schema.sql"),
  "utf8",
);

let ensurePromise = null;

/**
 * Create core tables (roles, users, businesses), triggers, indexes, and default roles
 * before dependent tables (contact_messages, grievances, otp_verifications) are initialized.
 */
async function ensureCoreTables() {
  if (!ensurePromise) {
    ensurePromise = pool.query(CORE_TABLES_SQL).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

module.exports = {
  ensureCoreTables,
  CORE_TABLES_SQL,
};
