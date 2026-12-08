const { pool } = require("../config/db");

let ensurePromise = null;

const GRIEVANCE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS grievances (
    id BIGSERIAL PRIMARY KEY,
    reference_code VARCHAR(32) UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    mobile VARCHAR(15),
    certificate_id VARCHAR(64),
    category VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN'
      CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
    verification_method VARCHAR(20) NOT NULL DEFAULT 'EMAIL_OTP'
      CHECK (verification_method IN ('ACCOUNT', 'EMAIL_OTP')),
    user_email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    admin_email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  ALTER TABLE grievances
    ADD COLUMN IF NOT EXISTS verification_method VARCHAR(20) NOT NULL DEFAULT 'EMAIL_OTP';

  CREATE INDEX IF NOT EXISTS idx_grievances_created_id
    ON grievances (created_at DESC, id DESC);

  CREATE INDEX IF NOT EXISTS idx_grievances_status_created
    ON grievances (status, created_at DESC, id DESC);

  CREATE INDEX IF NOT EXISTS idx_grievances_user_id
    ON grievances (user_id);
`;

async function ensureGrievanceTable() {
  if (!ensurePromise) {
    ensurePromise = pool.query(GRIEVANCE_TABLE_SQL).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

module.exports = {
  ensureGrievanceTable,
  GRIEVANCE_TABLE_SQL,
};
