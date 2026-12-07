const { pool } = require("../config/db");

/**
 * Resolve the registered user ID from an authenticated JWT or matching user email.
 */
async function resolveLinkedUserId(dbClient, { reqUser, emailLower }) {
  if (reqUser?.userId) {
    const check = await dbClient.query("SELECT id FROM users WHERE id = $1 LIMIT 1", [
      reqUser.userId,
    ]);
    if (check.rows.length > 0) return check.rows[0].id;
  }

  const byEmail = await dbClient.query(
    "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
    [emailLower],
  );
  return byEmail.rows[0]?.id ?? null;
}

/**
 * Fetch contact or grievance rows joined with linked user & business metadata.
 * Admin and Officer users see all rows; other roles see only their own submissions.
 */
async function fetchSupportRecords({ table, extraSelectSql, reqUser }) {
  const role = String(reqUser?.role || "").toUpperCase();
  const isStaff = role === "ADMIN" || role === "OFFICER";

  const params = [];
  let whereClause = "";
  if (!isStaff) {
    params.push(reqUser.userId);
    whereClause = `
      WHERE t.user_id = $1
         OR LOWER(t.email) = (SELECT LOWER(email) FROM users WHERE id = $1 LIMIT 1)
    `;
  }

  const result = await pool.query(
    `SELECT
      t.id,
      t.reference_code,
      t.user_id,
      t.full_name,
      t.email,
      t.mobile,
      ${extraSelectSql}
      t.message,
      t.user_email_sent,
      t.admin_email_sent,
      t.created_at,
      u.full_name AS registered_user_name,
      u.role_name AS user_role,
      u.account_status AS user_account_status,
      b.business_name,
      b.business_type,
      b.district,
      b.state
    FROM ${table} t
    LEFT JOIN users u ON u.id = t.user_id
    LEFT JOIN businesses b ON b.user_id = u.id
    ${whereClause}
    ORDER BY t.created_at DESC, t.id DESC
    LIMIT 200`,
    params,
  );

  return result.rows;
}

module.exports = {
  resolveLinkedUserId,
  fetchSupportRecords,
};
