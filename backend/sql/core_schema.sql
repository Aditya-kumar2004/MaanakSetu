-- Core tables, constraints, indexes, seed roles, and triggers for MaanakSetu.
-- Safe to run repeatedly on both fresh and existing databases.

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  role_name VARCHAR(30) NOT NULL UNIQUE
    CHECK (role_name IN ('BUSINESS', 'OFFICER', 'GATC', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO roles (role_name)
VALUES ('BUSINESS'), ('OFFICER'), ('GATC'), ('ADMIN')
ON CONFLICT (role_name) DO NOTHING;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  role_name VARCHAR(30) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  mobile VARCHAR(15) NOT NULL UNIQUE
    CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
  account_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (account_status IN ('PENDING', 'ACTIVE', 'SUSPENDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role_name VARCHAR(30);

UPDATE users u
SET role_name = r.role_name
FROM roles r
WHERE u.role_id = r.id
  AND (u.role_name IS NULL OR u.role_name <> r.role_name);

ALTER TABLE users
  ALTER COLUMN role_name SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_role_id
  ON users (role_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower
  ON users (LOWER(email));

CREATE OR REPLACE FUNCTION sync_user_role_name()
RETURNS TRIGGER AS $$
BEGIN
  SELECT role_name INTO NEW.role_name
  FROM roles
  WHERE id = NEW.role_id;

  IF NEW.role_name IS NULL THEN
    RAISE EXCEPTION 'Invalid role_id: %', NEW.role_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_users_sync_role_name'
      AND tgrelid = 'users'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_users_sync_role_name
      BEFORE INSERT OR UPDATE OF role_id ON users
      FOR EACH ROW
      EXECUTE FUNCTION sync_user_role_name();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_users_updated_at'
      AND tgrelid = 'users'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS businesses (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(200) NOT NULL,
  business_type VARCHAR(60) NOT NULL
    CHECK (business_type IN (
      'Retail shop',
      'Wholesale trader',
      'Fuel station',
      'Jewellery / Bullion',
      'Weighbridge operator',
      'Manufacturer',
      'Repairer',
      'Other'
    )),
  registration_number VARCHAR(30) UNIQUE,
  address TEXT NOT NULL,
  state VARCHAR(80) NOT NULL,
  district VARCHAR(80) NOT NULL,
  pincode CHAR(6) NOT NULL
    CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_state_district
  ON businesses (state, district);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_businesses_updated_at'
      AND tgrelid = 'businesses'::regclass
      AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER trg_businesses_updated_at
      BEFORE UPDATE ON businesses
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
