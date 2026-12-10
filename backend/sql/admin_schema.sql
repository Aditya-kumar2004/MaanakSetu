-- Admin Dashboard schema extensions, supporting tables, triggers, and indexes.
-- Safe to run repeatedly on both fresh and existing databases AFTER core, otp, contact, and grievance tables.

-- 1. Extend roles to support CONTROLLER (Approving Authority)
ALTER TABLE roles
  DROP CONSTRAINT IF EXISTS roles_role_name_check;

ALTER TABLE roles
  ADD CONSTRAINT roles_role_name_check
  CHECK (role_name IN ('BUSINESS', 'OFFICER', 'GATC', 'ADMIN', 'CONTROLLER'));

INSERT INTO roles (role_name)
VALUES ('CONTROLLER')
ON CONFLICT (role_name) DO NOTHING;

-- 2. Extend users with security, provisioning, profile photo, and admin preferences columns
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS admin_settings JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. Test Centres (GATC laboratories) — created before staff_profiles for FK reference
CREATE TABLE IF NOT EXISTS test_centres (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  licence_number VARCHAR(64) NOT NULL UNIQUE,
  state VARCHAR(80) NOT NULL,
  district VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  contact_mobile VARCHAR(15) NOT NULL
    CHECK (contact_mobile ~ '^[6-9][0-9]{9}$'),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_centres_state_district
  ON test_centres (state, district);

CREATE INDEX IF NOT EXISTS idx_test_centres_status
  ON test_centres (status);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_test_centres_updated_at'
      AND tgrelid = 'test_centres'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_test_centres_updated_at
      BEFORE UPDATE ON test_centres
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- 4. Staff Profiles (for OFFICER, GATC, CONTROLLER, ADMIN accounts)
CREATE TABLE IF NOT EXISTS staff_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  employee_id VARCHAR(64) NOT NULL UNIQUE,
  designation VARCHAR(120) NOT NULL,
  department VARCHAR(120) NOT NULL,
  state VARCHAR(80) NOT NULL,
  district VARCHAR(80) NOT NULL,
  test_centre_id BIGINT REFERENCES test_centres(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_profiles_state_district
  ON staff_profiles (state, district);

CREATE INDEX IF NOT EXISTS idx_staff_profiles_test_centre_id
  ON staff_profiles (test_centre_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_staff_profiles_updated_at'
      AND tgrelid = 'staff_profiles'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_staff_profiles_updated_at
      BEFORE UPDATE ON staff_profiles
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- 5. Immutable Audit Logs (UPDATE and DELETE strictly blocked by trigger)
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(30) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(64),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_id
  ON audit_logs (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id
  ON audit_logs (actor_user_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action
  ON audit_logs (action);

CREATE OR REPLACE FUNCTION prevent_audit_logs_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is immutable and append-only; UPDATE and DELETE are not permitted';
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_audit_logs_immutable'
      AND tgrelid = 'audit_logs'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_audit_logs_immutable
      BEFORE UPDATE OR DELETE ON audit_logs
      FOR EACH ROW
      EXECUTE FUNCTION prevent_audit_logs_mutation();
  END IF;
END $$;

-- 6. Grievance Status Updates (audit history per grievance)
CREATE TABLE IF NOT EXISTS grievance_updates (
  id BIGSERIAL PRIMARY KEY,
  grievance_id BIGINT NOT NULL REFERENCES grievances(id) ON DELETE CASCADE,
  old_status VARCHAR(30) NOT NULL
    CHECK (old_status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
  new_status VARCHAR(30) NOT NULL
    CHECK (new_status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
  remarks TEXT NOT NULL,
  updated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_grievance_updates_grievance_id
  ON grievance_updates (grievance_id, created_at DESC, id DESC);

-- 7. Official Portal Notices (managed by Admin, public view shows is_published = TRUE)
CREATE TABLE IF NOT EXISTS notices (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(250) NOT NULL,
  body TEXT NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Circulars & Orders',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_published
  ON notices (is_published, published_at DESC, id DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_notices_updated_at'
      AND tgrelid = 'notices'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_notices_updated_at
      BEFORE UPDATE ON notices
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- 8. Contact Enquiry Replies (official Admin replies emailed to visitors/users)
CREATE TABLE IF NOT EXISTS contact_replies (
  id BIGSERIAL PRIMARY KEY,
  contact_message_id BIGINT NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
  subject VARCHAR(200) NOT NULL,
  reply_message TEXT NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  sent_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_replies_contact_id
  ON contact_replies (contact_message_id, created_at DESC, id DESC);
