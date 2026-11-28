-- Add role_name column to users and keep it automatically synced with roles(id)

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role_name VARCHAR(30);

UPDATE users u
SET role_name = r.role_name
FROM roles r
WHERE u.role_id = r.id
  AND (u.role_name IS NULL OR u.role_name <> r.role_name);

ALTER TABLE users
  ALTER COLUMN role_name SET NOT NULL;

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

DROP TRIGGER IF EXISTS trg_users_sync_role_name ON users;
CREATE TRIGGER trg_users_sync_role_name
  BEFORE INSERT OR UPDATE OF role_id ON users
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_role_name();
