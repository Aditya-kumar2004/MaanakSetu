const { pool } = require("../config/db");

let ensurePromise = null;

const OTP_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS otp_verifications (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    purpose VARCHAR(30) NOT NULL DEFAULT 'REGISTER'
      CHECK (purpose IN ('REGISTER', 'RESET_PASSWORD', 'GRIEVANCE')),
    otp_hash TEXT NOT NULL,
    verification_token TEXT,
    attempts SMALLINT NOT NULL DEFAULT 0,
    max_attempts SMALLINT NOT NULL DEFAULT 5,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  ALTER TABLE otp_verifications
    DROP CONSTRAINT IF EXISTS otp_verifications_purpose_check;

  ALTER TABLE otp_verifications
    ADD CONSTRAINT otp_verifications_purpose_check
    CHECK (purpose IN ('REGISTER', 'RESET_PASSWORD', 'GRIEVANCE'));

  CREATE INDEX IF NOT EXISTS idx_otp_email_purpose_created
    ON otp_verifications (LOWER(email), purpose, created_at DESC);
`;

async function ensureOtpTable() {
  if (!ensurePromise) {
    ensurePromise = pool.query(OTP_TABLE_SQL).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

module.exports = {
  ensureOtpTable,
  OTP_TABLE_SQL,
};
