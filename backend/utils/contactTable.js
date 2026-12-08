const { pool } = require("../config/db");

let ensurePromise = null;

const CONTACT_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS contact_messages (
    id BIGSERIAL PRIMARY KEY,
    reference_code VARCHAR(32) UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    mobile VARCHAR(15),
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    user_email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    admin_email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  ALTER TABLE contact_messages
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

  CREATE INDEX IF NOT EXISTS idx_contact_messages_created_id
    ON contact_messages (created_at DESC, id DESC);

  CREATE INDEX IF NOT EXISTS idx_contact_messages_user_id
    ON contact_messages (user_id);
`;

async function ensureContactTable() {
  if (!ensurePromise) {
    ensurePromise = pool.query(CONTACT_TABLE_SQL).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

module.exports = {
  ensureContactTable,
  CONTACT_TABLE_SQL,
};
