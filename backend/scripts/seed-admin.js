const path = require("path");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { pool, testConnection } = require("../config/db");
const { ensureCoreTables } = require("../utils/coreTables");
const { ensureOtpTable } = require("../utils/otpTable");
const { ensureContactTable } = require("../utils/contactTable");
const { ensureGrievanceTable } = require("../utils/grievanceTable");
const { ensureAdminTables } = require("../utils/adminTables");
const { passwordStrength } = require("../validators/authValidator");

function validateAdminEnv() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const fullName = String(process.env.ADMIN_NAME || "").trim();
  const mobile = String(process.env.ADMIN_MOBILE || "").trim();

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("ADMIN_EMAIL in .env must be a valid email address.");
  }
  if (!fullName || fullName.length < 3) {
    throw new Error("ADMIN_NAME in .env must be at least 3 characters.");
  }
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    throw new Error("ADMIN_MOBILE in .env must be a valid 10-digit Indian mobile number.");
  }
  if (password.length < 8 || passwordStrength(password) < 3) {
    throw new Error(
      "ADMIN_PASSWORD in .env must be at least 8 characters with mixed case, digits, or symbols.",
    );
  }

  return { email, password, fullName, mobile };
}

async function main() {
  const adminInput = validateAdminEnv();

  await testConnection();
  await ensureCoreTables();
  await Promise.all([ensureOtpTable(), ensureContactTable(), ensureGrievanceTable()]);
  await ensureAdminTables();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const roleRes = await client.query("SELECT id FROM roles WHERE role_name = 'ADMIN' LIMIT 1");
    if (roleRes.rows.length === 0) {
      throw new Error("ADMIN role is missing from roles table.");
    }
    const adminRoleId = roleRes.rows[0].id;

    const existing = await client.query(
      "SELECT id, email, mobile, role_name FROM users WHERE LOWER(email) = $1 OR mobile = $2 LIMIT 1",
      [adminInput.email, adminInput.mobile],
    );

    if (existing.rows.length > 0) {
      const user = existing.rows[0];
      if (user.role_name !== "ADMIN") {
        throw new Error(
          `A non-ADMIN user (#${user.id}) already uses ADMIN_EMAIL or ADMIN_MOBILE. Use distinct values in .env.`,
        );
      }

      await client.query(
        `INSERT INTO staff_profiles (user_id, employee_id, designation, department, state, district)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO NOTHING`,
        [
          user.id,
          `ADM-${String(user.id).padStart(4, "0")}`,
          "System Administrator",
          "Legal Metrology Headquarters",
          "Delhi",
          "New Delhi",
        ],
      );

      await client.query("COMMIT");
      console.log(`Admin account already exists for ${user.email} (id: ${user.id}).`);
      return;
    }

    const passwordHash = await bcrypt.hash(adminInput.password, 10);
    const userRes = await client.query(
      `INSERT INTO users (
         role_id, full_name, email, mobile, password_hash,
         email_verified, mobile_verified, account_status, must_change_password
       )
       VALUES ($1, $2, $3, $4, $5, TRUE, TRUE, 'ACTIVE', FALSE)
       RETURNING id, email`,
      [adminRoleId, adminInput.fullName, adminInput.email, adminInput.mobile, passwordHash],
    );
    const createdAdmin = userRes.rows[0];

    await client.query(
      `INSERT INTO staff_profiles (user_id, employee_id, designation, department, state, district)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO NOTHING`,
      [
        createdAdmin.id,
        `ADM-${String(createdAdmin.id).padStart(4, "0")}`,
        "System Administrator",
        "Legal Metrology Headquarters",
        "Delhi",
        "New Delhi",
      ],
    );

    await client.query(
      `INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata)
       VALUES ($1, 'ADMIN', 'SEED_ADMIN', 'USER', $2, $3::jsonb)`,
      [
        createdAdmin.id,
        String(createdAdmin.id),
        JSON.stringify({ source: "seed:admin", email: createdAdmin.email }),
      ],
    );

    await client.query("COMMIT");
    console.log(`Seeded ADMIN account for ${createdAdmin.email} (id: ${createdAdmin.id}).`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("seed:admin failed:", err.message);
  process.exit(1);
});
