const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { writeAudit } = require("../utils/audit");
const { buildPagination, escapeLikePattern } = require("../utils/supportRecords");

const ROLE_FILTERS = ["BUSINESS", "OFFICER", "GATC", "CONTROLLER", "ADMIN"];
const STATUS_FILTERS = ["ACTIVE", "PENDING", "SUSPENDED"];

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateTemporaryPassword(length = 12) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];
  while (chars.length < length) {
    chars.push(all[crypto.randomInt(all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function parsePositiveId(rawId, label = "ID") {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(400, `Invalid ${label}.`);
  }
  return id;
}

async function getOverview() {
  const [
    roleCountsRes,
    statusCountsRes,
    businessesRes,
    testCentresRes,
    grievanceStatusRes,
    contactCountsRes,
    monthlyRegRes,
    grievanceCatRes,
    recentAuditRes,
    overdueGrvRes,
    pendingAccRes,
  ] = await Promise.all([
    pool.query("SELECT role_name, COUNT(*)::int AS count FROM users GROUP BY role_name"),
    pool.query("SELECT account_status, COUNT(*)::int AS count FROM users GROUP BY account_status"),
    pool.query("SELECT COUNT(*)::int AS total FROM businesses"),
    pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active
       FROM test_centres`,
    ),
    pool.query("SELECT status, COUNT(*)::int AS count FROM grievances GROUP BY status"),
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS last_7_days,
         COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS last_30_days
       FROM contact_messages`,
    ),
    pool.query(
      `SELECT
         TO_CHAR(m.month_start, 'YYYY-MM') AS month_key,
         TO_CHAR(m.month_start, 'Mon') AS label,
         COALESCE(COUNT(u.id), 0)::int AS count
       FROM generate_series(
         date_trunc('month', NOW()) - INTERVAL '11 months',
         date_trunc('month', NOW()),
         INTERVAL '1 month'
       ) AS m(month_start)
       LEFT JOIN users u
         ON date_trunc('month', u.created_at) = m.month_start
       GROUP BY m.month_start
       ORDER BY m.month_start ASC`,
    ),
    pool.query(
      `SELECT category, COUNT(*)::int AS count
       FROM grievances
       GROUP BY category
       ORDER BY count DESC, category ASC`,
    ),
    pool.query(
      `SELECT
         a.id,
         a.actor_user_id,
         a.actor_role,
         u.full_name AS actor_name,
         u.email AS actor_email,
         a.action,
         a.entity_type,
         a.entity_id,
         a.metadata,
         a.ip_address,
         a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_user_id
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 10`,
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'OPEN' AND created_at < NOW() - INTERVAL '7 days')::int AS count,
         COALESCE(
           json_agg(
             json_build_object(
               'id', id,
               'referenceCode', reference_code,
               'fullName', full_name,
               'category', category,
               'createdAt', created_at
             )
             ORDER BY created_at ASC
           ) FILTER (WHERE status = 'OPEN' AND created_at < NOW() - INTERVAL '7 days'),
           '[]'::json
         ) AS items
       FROM (
         SELECT id, reference_code, full_name, category, status, created_at
         FROM grievances
         WHERE status = 'OPEN' AND created_at < NOW() - INTERVAL '7 days'
         ORDER BY created_at ASC
         LIMIT 5
       ) sub`,
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM users WHERE account_status = 'PENDING') AS count,
         COALESCE(
           json_agg(
             json_build_object(
               'id', id,
               'fullName', full_name,
               'email', email,
               'role', role_name,
               'createdAt', created_at
             )
             ORDER BY created_at DESC
           ),
           '[]'::json
         ) AS items
       FROM (
         SELECT id, full_name, email, role_name, created_at
         FROM users
         WHERE account_status = 'PENDING'
         ORDER BY created_at DESC
         LIMIT 5
       ) sub`,
    ),
  ]);

  const usersByRole = { BUSINESS: 0, OFFICER: 0, GATC: 0, CONTROLLER: 0, ADMIN: 0 };
  for (const row of roleCountsRes.rows) {
    usersByRole[row.role_name] = row.count;
  }

  const usersByStatus = { ACTIVE: 0, PENDING: 0, SUSPENDED: 0 };
  for (const row of statusCountsRes.rows) {
    usersByStatus[row.account_status] = row.count;
  }

  const grievancesByStatus = { OPEN: 0, IN_REVIEW: 0, RESOLVED: 0, CLOSED: 0 };
  for (const row of grievanceStatusRes.rows) {
    grievancesByStatus[row.status] = row.count;
  }

  const totalUsers = Object.values(usersByRole).reduce((a, b) => a + b, 0);
  const totalGrievances = Object.values(grievancesByStatus).reduce((a, b) => a + b, 0);
  const contactRow = contactCountsRes.rows[0] || {};
  const tcRow = testCentresRes.rows[0] || {};

  // Exact count query for overdue grievances so capped LIMIT 5 sub doesn't cap the total
  const exactOverdueRes = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM grievances
     WHERE status = 'OPEN' AND created_at < NOW() - INTERVAL '7 days'`,
  );

  return {
    counts: {
      totalUsers,
      usersByRole,
      usersByStatus,
      businesses: businessesRes.rows[0]?.total ?? 0,
      testCentres: tcRow.total ?? 0,
      activeTestCentres: tcRow.active ?? 0,
      totalGrievances,
      grievancesByStatus,
      contactMessages: {
        total: contactRow.total ?? 0,
        last7Days: contactRow.last_7_days ?? 0,
        last30Days: contactRow.last_30_days ?? 0,
      },
    },
    registrationsByMonth: monthlyRegRes.rows.map((r) => ({
      monthKey: r.month_key,
      label: r.label,
      count: r.count,
    })),
    grievancesByCategory: grievanceCatRes.rows,
    recentAuditLogs: recentAuditRes.rows.map((r) => ({
      id: r.id,
      actorUserId: r.actor_user_id,
      actorRole: r.actor_role,
      actorName: r.actor_name || null,
      actorEmail: r.actor_email || null,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      metadata: r.metadata,
      ipAddress: r.ip_address,
      createdAt: r.created_at,
    })),
    attention: {
      overdueGrievancesCount: exactOverdueRes.rows[0]?.count ?? 0,
      overdueGrievances: overdueGrvRes.rows[0]?.items ?? [],
      pendingAccountsCount: pendingAccRes.rows[0]?.count ?? 0,
      pendingAccounts: pendingAccRes.rows[0]?.items ?? [],
    },
  };
}

async function listUsers({ page, limit, search, role, status, district }) {
  const params = [];
  const conditions = [];

  if (role && role !== "ALL") {
    const normalized = String(role).trim().toUpperCase();
    if (!ROLE_FILTERS.includes(normalized)) {
      throw createHttpError(400, "Invalid role filter.");
    }
    params.push(normalized);
    conditions.push(`u.role_name = $${params.length}`);
  }

  if (status && status !== "ALL") {
    const normalized = String(status).trim().toUpperCase();
    if (!STATUS_FILTERS.includes(normalized)) {
      throw createHttpError(400, "Invalid status filter.");
    }
    params.push(normalized);
    conditions.push(`u.account_status = $${params.length}`);
  }

  if (district && district !== "ALL") {
    params.push(String(district).trim());
    conditions.push(`LOWER(COALESCE(sp.district, b.district, '')) = LOWER($${params.length})`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(
      COALESCE(u.full_name, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.email, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.mobile, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(sp.employee_id, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(b.business_name, '') ILIKE ${p} ESCAPE '\\'
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const baseJoins = `
    FROM users u
    LEFT JOIN staff_profiles sp ON sp.user_id = u.id
    LEFT JOIN test_centres tc ON tc.id = sp.test_centre_id
    LEFT JOIN businesses b ON b.user_id = u.id
  `;

  const [countRes, rowsRes, roleSummaryRes, districtsRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total ${baseJoins} ${whereClause}`, params),
    pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.mobile,
         u.role_name,
         u.account_status,
         u.email_verified,
         u.avatar_url,
         u.must_change_password,
         u.last_login_at,
         u.created_at,
         sp.employee_id,
         sp.designation,
         sp.department,
         sp.state AS staff_state,
         sp.district AS staff_district,
         sp.test_centre_id,
         tc.name AS test_centre_name,
         b.id AS business_id,
         b.business_name,
         b.business_type
       ${baseJoins}
       ${whereClause}
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
    pool.query(
      `SELECT
         role_name,
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE account_status = 'ACTIVE')::int AS active,
         COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW()))::int AS this_month,
         COUNT(*) FILTER (
           WHERE created_at >= date_trunc('month', NOW()) - INTERVAL '1 month'
             AND created_at < date_trunc('month', NOW())
         )::int AS last_month
       FROM users
       GROUP BY role_name`,
    ),
    pool.query(
      `SELECT DISTINCT d AS district
       FROM (
         SELECT NULLIF(TRIM(district), '') AS d FROM staff_profiles
         UNION
         SELECT NULLIF(TRIM(district), '') AS d FROM businesses
       ) sub
       WHERE d IS NOT NULL
       ORDER BY d ASC`,
    ),
  ]);

  const roleSummary = {
    BUSINESS: { total: 0, active: 0, thisMonth: 0, lastMonth: 0 },
    OFFICER: { total: 0, active: 0, thisMonth: 0, lastMonth: 0 },
    GATC: { total: 0, active: 0, thisMonth: 0, lastMonth: 0 },
    ADMIN: { total: 0, active: 0, thisMonth: 0, lastMonth: 0 },
    CONTROLLER: { total: 0, active: 0, thisMonth: 0, lastMonth: 0 },
  };
  for (const row of roleSummaryRes.rows) {
    roleSummary[row.role_name] = {
      total: row.total,
      active: row.active,
      thisMonth: row.this_month,
      lastMonth: row.last_month,
    };
  }

  const total = countRes.rows[0]?.total ?? 0;
  return {
    items: rowsRes.rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      mobile: r.mobile,
      role: r.role_name,
      accountStatus: r.account_status,
      emailVerified: Boolean(r.email_verified),
      avatarUrl: r.avatar_url || null,
      mustChangePassword: Boolean(r.must_change_password),
      lastLoginAt: r.last_login_at,
      createdAt: r.created_at,
      staffProfile: r.employee_id
        ? {
            employeeId: r.employee_id,
            designation: r.designation,
            department: r.department,
            state: r.staff_state,
            district: r.staff_district,
            testCentreId: r.test_centre_id,
            testCentreName: r.test_centre_name || null,
          }
        : null,
      business: r.business_id
        ? {
            id: r.business_id,
            businessName: r.business_name,
            businessType: r.business_type,
          }
        : null,
    })),
    districts: districtsRes.rows.map((r) => r.district),
    summary: { roles: roleSummary },
    pagination: buildPagination(total, page, limit),
  };
}

async function getUserDetail(rawId) {
  const userId = parsePositiveId(rawId, "user ID");
  const result = await pool.query(
    `SELECT
       u.id,
       u.full_name,
       u.email,
       u.mobile,
       u.role_name,
       u.account_status,
       u.email_verified,
       u.mobile_verified,
       u.avatar_url,
       u.must_change_password,
       u.last_login_at,
       u.created_by,
       u.created_at,
       u.updated_at,
       creator.full_name AS created_by_name,
       creator.email AS created_by_email,
       sp.employee_id,
       sp.designation,
       sp.department,
       sp.state AS staff_state,
       sp.district AS staff_district,
       sp.test_centre_id,
       tc.name AS test_centre_name,
       tc.licence_number AS test_centre_licence,
       b.id AS business_id,
       b.business_name,
       b.business_type,
       b.registration_number,
       b.address AS business_address,
       b.state AS business_state,
       b.district AS business_district,
       b.pincode AS business_pincode
     FROM users u
     LEFT JOIN users creator ON creator.id = u.created_by
     LEFT JOIN staff_profiles sp ON sp.user_id = u.id
     LEFT JOIN test_centres tc ON tc.id = sp.test_centre_id
     LEFT JOIN businesses b ON b.user_id = u.id
     WHERE u.id = $1
     LIMIT 1`,
    [userId],
  );

  if (result.rows.length === 0) {
    throw createHttpError(404, "User not found.");
  }

  const r = result.rows[0];
  return {
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    mobile: r.mobile,
    role: r.role_name,
    accountStatus: r.account_status,
    emailVerified: Boolean(r.email_verified),
    mobileVerified: Boolean(r.mobile_verified),
    avatarUrl: r.avatar_url || null,
    mustChangePassword: Boolean(r.must_change_password),
    lastLoginAt: r.last_login_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    createdBy: r.created_by
      ? { id: r.created_by, fullName: r.created_by_name, email: r.created_by_email }
      : null,
    staffProfile: r.employee_id
      ? {
          employeeId: r.employee_id,
          designation: r.designation,
          department: r.department,
          state: r.staff_state,
          district: r.staff_district,
          testCentreId: r.test_centre_id,
          testCentreName: r.test_centre_name || null,
          testCentreLicence: r.test_centre_licence || null,
        }
      : null,
    business: r.business_id
      ? {
          id: r.business_id,
          businessName: r.business_name,
          businessType: r.business_type,
          registrationNumber: r.registration_number,
          address: r.business_address,
          state: r.business_state,
          district: r.business_district,
          pincode: r.business_pincode,
        }
      : null,
  };
}

async function assertUniqueUserContact(client, emailLower, mobile) {
  const dupUser = await client.query(
    "SELECT id, email, mobile FROM users WHERE LOWER(email) = $1 OR mobile = $2 LIMIT 1",
    [emailLower, mobile],
  );
  if (dupUser.rows.length > 0) {
    const existing = dupUser.rows[0];
    throw createHttpError(
      409,
      existing.email.toLowerCase() === emailLower
        ? "An account with this email already exists."
        : "An account with this mobile number already exists.",
    );
  }
}

async function createStaffUser(data, { actorUserId, actorRole, ipAddress }) {
  const emailLower = data.email.toLowerCase();
  const tempPassword = generateTemporaryPassword(12);
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const client = await pool.connect();
  let created;

  try {
    await client.query("BEGIN");

    await assertUniqueUserContact(client, emailLower, data.mobile);

    const dupEmp = await client.query(
      "SELECT id FROM staff_profiles WHERE UPPER(employee_id) = UPPER($1) LIMIT 1",
      [data.employeeId],
    );
    if (dupEmp.rows.length > 0) {
      throw createHttpError(409, "A staff profile with this Employee ID already exists.");
    }

    if (data.testCentreId !== null) {
      const tcCheck = await client.query("SELECT id FROM test_centres WHERE id = $1 LIMIT 1", [
        data.testCentreId,
      ]);
      if (tcCheck.rows.length === 0) {
        throw createHttpError(400, "Selected test centre does not exist.");
      }
    }

    const roleRes = await client.query("SELECT id FROM roles WHERE role_name = $1 LIMIT 1", [
      data.role,
    ]);
    if (roleRes.rows.length === 0) {
      throw createHttpError(500, `Role ${data.role} is missing in database.`);
    }

    const userRes = await client.query(
      `INSERT INTO users (
         role_id, full_name, email, mobile, password_hash,
         email_verified, mobile_verified, account_status, must_change_password, created_by
       )
       VALUES ($1, $2, $3, $4, $5, TRUE, TRUE, 'ACTIVE', TRUE, $6)
       RETURNING id, full_name, email, mobile, role_name, account_status, must_change_password, created_at`,
      [roleRes.rows[0].id, data.fullName, emailLower, data.mobile, passwordHash, actorUserId],
    );
    const userRow = userRes.rows[0];

    await client.query(
      `INSERT INTO staff_profiles (
         user_id, employee_id, designation, department, state, district, test_centre_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userRow.id,
        data.employeeId,
        data.designation,
        data.department,
        data.state,
        data.district,
        data.testCentreId,
      ],
    );

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "CREATE_USER",
      entityType: "USER",
      entityId: userRow.id,
      metadata: {
        email: userRow.email,
        role: userRow.role_name,
        employeeId: data.employeeId,
        department: data.department,
        testCentreId: data.testCentreId,
      },
      ipAddress,
    });

    await client.query("COMMIT");

    created = {
      id: userRow.id,
      fullName: userRow.full_name,
      email: userRow.email,
      mobile: userRow.mobile,
      role: userRow.role_name,
      accountStatus: userRow.account_status,
      mustChangePassword: Boolean(userRow.must_change_password),
      createdAt: userRow.created_at,
      staffProfile: {
        employeeId: data.employeeId,
        designation: data.designation,
        department: data.department,
        state: data.state,
        district: data.district,
        testCentreId: data.testCentreId,
      },
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return { user: created, tempPassword };
}

async function updateUserStatus(rawId, { status, reason }, { actorUserId, actorRole, ipAddress }) {
  const targetId = parsePositiveId(rawId, "user ID");
  if (Number(targetId) === Number(actorUserId) && status === "SUSPENDED") {
    throw createHttpError(400, "Administrators cannot suspend their own account.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userRes = await client.query(
      `SELECT id, full_name, email, role_name, account_status
       FROM users
       WHERE id = $1
       LIMIT 1
       FOR UPDATE`,
      [targetId],
    );
    if (userRes.rows.length === 0) {
      throw createHttpError(404, "User not found.");
    }
    const target = userRes.rows[0];

    if (target.role_name === "ADMIN" && status === "SUSPENDED" && target.account_status === "ACTIVE") {
      const activeAdmins = await client.query(
        `SELECT id
         FROM users
         WHERE role_name = 'ADMIN' AND account_status = 'ACTIVE'
         FOR UPDATE`,
      );
      if (activeAdmins.rows.length <= 1) {
        throw createHttpError(400, "Cannot suspend the last active administrator account.");
      }
    }

    const updatedRes = await client.query(
      `UPDATE users
       SET account_status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING id, full_name, email, role_name, account_status, updated_at`,
      [status, targetId],
    );
    const updated = updatedRes.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: status === "SUSPENDED" ? "SUSPEND_USER" : "ACTIVATE_USER",
      entityType: "USER",
      entityId: targetId,
      metadata: {
        email: target.email,
        previousStatus: target.account_status,
        newStatus: status,
        reason,
      },
      ipAddress,
    });

    await client.query("COMMIT");
    return {
      id: updated.id,
      fullName: updated.full_name,
      email: updated.email,
      role: updated.role_name,
      accountStatus: updated.account_status,
      updatedAt: updated.updated_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function resetUserTemporaryPassword(rawId, { actorUserId, actorRole, ipAddress }) {
  const targetId = parsePositiveId(rawId, "user ID");
  const tempPassword = generateTemporaryPassword(12);
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const client = await pool.connect();
  let targetUser;

  try {
    await client.query("BEGIN");

    const userRes = await client.query(
      `SELECT id, full_name, email, role_name
       FROM users
       WHERE id = $1
       LIMIT 1
       FOR UPDATE`,
      [targetId],
    );
    if (userRes.rows.length === 0) {
      throw createHttpError(404, "User not found.");
    }
    targetUser = userRes.rows[0];

    await client.query(
      `UPDATE users
       SET password_hash = $1,
           must_change_password = TRUE,
           updated_at = NOW()
       WHERE id = $2`,
      [passwordHash, targetId],
    );

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "RESET_USER_PASSWORD",
      entityType: "USER",
      entityId: targetId,
      metadata: { email: targetUser.email, role: targetUser.role_name },
      ipAddress,
    });

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return {
    user: {
      id: targetUser.id,
      fullName: targetUser.full_name,
      email: targetUser.email,
      role: targetUser.role_name,
    },
    tempPassword,
  };
}

async function listBusinesses({ page, limit, search, state, district, status }) {
  const params = [];
  const conditions = [];

  if (state && state !== "ALL") {
    params.push(state.trim());
    conditions.push(`LOWER(b.state) = LOWER($${params.length})`);
  }

  if (district && district !== "ALL") {
    params.push(district.trim());
    conditions.push(`LOWER(b.district) = LOWER($${params.length})`);
  }

  if (status && status !== "ALL") {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!STATUS_FILTERS.includes(normalizedStatus)) {
      throw createHttpError(400, "Invalid status filter.");
    }
    params.push(normalizedStatus);
    conditions.push(`u.account_status = $${params.length}`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(
      COALESCE(b.business_name, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(b.registration_number, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(b.address, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.full_name, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.email, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.mobile, '') ILIKE ${p} ESCAPE '\\'
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;
  const stateFilterParam = state && state !== "ALL" ? state.trim() : null;

  const [countRes, rowsRes, statesRes, districtsRes, summaryRes] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total
       FROM businesses b
       INNER JOIN users u ON u.id = b.user_id
       ${whereClause}`,
      params,
    ),
    pool.query(
      `SELECT
         b.id,
         b.user_id,
         b.business_name,
         b.business_type,
         b.registration_number,
         b.address,
         b.state,
         b.district,
         b.pincode,
         b.created_at,
         u.full_name AS owner_name,
         u.email AS owner_email,
         u.mobile AS owner_mobile,
         u.account_status AS owner_status,
         u.email_verified AS owner_verified
       FROM businesses b
       INNER JOIN users u ON u.id = b.user_id
       ${whereClause}
       ORDER BY b.created_at DESC, b.id DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
    pool.query("SELECT DISTINCT state FROM businesses ORDER BY state ASC"),
    pool.query(
      `SELECT DISTINCT district
       FROM businesses
       WHERE ($1::text IS NULL OR LOWER(state) = LOWER($1))
         AND NULLIF(TRIM(district), '') IS NOT NULL
       ORDER BY district ASC`,
      [stateFilterParam],
    ),
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE b.created_at >= date_trunc('month', NOW()))::int AS total_this_month,
         COUNT(*) FILTER (
           WHERE b.created_at >= date_trunc('month', NOW()) - INTERVAL '1 month'
             AND b.created_at < date_trunc('month', NOW())
         )::int AS total_last_month,
         COUNT(*) FILTER (WHERE u.account_status = 'ACTIVE')::int AS active_total,
         COUNT(*) FILTER (
           WHERE u.account_status = 'ACTIVE' AND b.created_at >= date_trunc('month', NOW())
         )::int AS active_this_month,
         COUNT(*) FILTER (WHERE u.account_status = 'PENDING')::int AS pending_total,
         COUNT(*) FILTER (
           WHERE u.account_status = 'PENDING' AND b.created_at >= date_trunc('month', NOW())
         )::int AS pending_this_month,
         COUNT(*) FILTER (WHERE u.account_status = 'SUSPENDED')::int AS suspended_total,
         COUNT(*) FILTER (
           WHERE u.account_status = 'SUSPENDED' AND b.created_at >= date_trunc('month', NOW())
         )::int AS suspended_this_month
       FROM businesses b
       INNER JOIN users u ON u.id = b.user_id`,
    ),
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  const sRow = summaryRes.rows[0] || {};
  return {
    items: rowsRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      businessName: r.business_name,
      businessType: r.business_type,
      registrationNumber: r.registration_number,
      address: r.address,
      state: r.state,
      district: r.district,
      pincode: r.pincode,
      createdAt: r.created_at,
      ownerName: r.owner_name,
      ownerEmail: r.owner_email,
      ownerMobile: r.owner_mobile,
      ownerStatus: r.owner_status,
      ownerVerified: Boolean(r.owner_verified),
    })),
    states: statesRes.rows.map((r) => r.state),
    districts: districtsRes.rows.map((r) => r.district),
    summary: {
      total: sRow.total ?? 0,
      thisMonth: sRow.total_this_month ?? 0,
      lastMonth: sRow.total_last_month ?? 0,
      active: sRow.active_total ?? 0,
      activeThisMonth: sRow.active_this_month ?? 0,
      pending: sRow.pending_total ?? 0,
      pendingThisMonth: sRow.pending_this_month ?? 0,
      suspended: sRow.suspended_total ?? 0,
      suspendedThisMonth: sRow.suspended_this_month ?? 0,
    },
    pagination: buildPagination(total, page, limit),
  };
}

async function createBusinessAccount(data, { actorUserId, actorRole, ipAddress }) {
  const emailLower = data.email.toLowerCase();
  const regNum = data.registrationNumber ? data.registrationNumber.trim().toUpperCase() : null;
  const tempPassword = generateTemporaryPassword(12);
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const client = await pool.connect();
  let created;

  try {
    await client.query("BEGIN");

    await assertUniqueUserContact(client, emailLower, data.mobile);

    if (regNum) {
      const dupReg = await client.query(
        "SELECT id FROM businesses WHERE UPPER(registration_number) = UPPER($1) LIMIT 1",
        [regNum],
      );
      if (dupReg.rows.length > 0) {
        throw createHttpError(409, "A business with this GST / licence number already exists.");
      }
    }

    const roleRes = await client.query("SELECT id FROM roles WHERE role_name = 'BUSINESS' LIMIT 1");
    if (roleRes.rows.length === 0) {
      throw createHttpError(500, "Role BUSINESS is missing in database.");
    }

    const userRes = await client.query(
      `INSERT INTO users (
         role_id, full_name, email, mobile, password_hash,
         email_verified, mobile_verified, account_status, must_change_password, created_by
       )
       VALUES ($1, $2, $3, $4, $5, TRUE, TRUE, $6, TRUE, $7)
       RETURNING id, full_name, email, mobile, account_status, created_at`,
      [
        roleRes.rows[0].id,
        data.fullName,
        emailLower,
        data.mobile,
        passwordHash,
        data.accountStatus || "ACTIVE",
        actorUserId,
      ],
    );
    const ownerRow = userRes.rows[0];

    const bizRes = await client.query(
      `INSERT INTO businesses (
         user_id, business_name, business_type, registration_number, address, state, district, pincode
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        ownerRow.id,
        data.businessName,
        data.businessType,
        regNum,
        data.address,
        data.state,
        data.district,
        data.pincode,
      ],
    );
    const biz = bizRes.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "CREATE_BUSINESS",
      entityType: "BUSINESS",
      entityId: biz.id,
      metadata: {
        businessName: biz.business_name,
        ownerEmail: ownerRow.email,
        state: biz.state,
        district: biz.district,
        accountStatus: ownerRow.account_status,
      },
      ipAddress,
    });

    await client.query("COMMIT");

    created = {
      id: biz.id,
      userId: ownerRow.id,
      businessName: biz.business_name,
      businessType: biz.business_type,
      registrationNumber: biz.registration_number,
      address: biz.address,
      state: biz.state,
      district: biz.district,
      pincode: biz.pincode,
      createdAt: biz.created_at,
      ownerName: ownerRow.full_name,
      ownerEmail: ownerRow.email,
      ownerMobile: ownerRow.mobile,
      ownerStatus: ownerRow.account_status,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return { business: created, tempPassword };
}

async function getBusinessDetail(rawId) {
  const businessId = parsePositiveId(rawId, "business ID");
  const result = await pool.query(
    `SELECT
       b.id,
       b.user_id,
       b.business_name,
       b.business_type,
       b.registration_number,
       b.address,
       b.state,
       b.district,
       b.pincode,
       b.created_at,
       b.updated_at,
       u.full_name AS owner_name,
       u.email AS owner_email,
       u.mobile AS owner_mobile,
       u.account_status AS owner_status,
       u.email_verified,
       u.last_login_at
     FROM businesses b
     INNER JOIN users u ON u.id = b.user_id
     WHERE b.id = $1
     LIMIT 1`,
    [businessId],
  );

  if (result.rows.length === 0) {
    throw createHttpError(404, "Business not found.");
  }

  const r = result.rows[0];
  const [grvCountRes, cntCountRes] = await Promise.all([
    pool.query("SELECT COUNT(*)::int AS c FROM grievances WHERE user_id = $1", [r.user_id]),
    pool.query("SELECT COUNT(*)::int AS c FROM contact_messages WHERE user_id = $1", [r.user_id]),
  ]);

  return {
    id: r.id,
    userId: r.user_id,
    businessName: r.business_name,
    businessType: r.business_type,
    registrationNumber: r.registration_number,
    address: r.address,
    state: r.state,
    district: r.district,
    pincode: r.pincode,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    owner: {
      id: r.user_id,
      fullName: r.owner_name,
      email: r.owner_email,
      mobile: r.owner_mobile,
      accountStatus: r.owner_status,
      emailVerified: r.email_verified,
      lastLoginAt: r.last_login_at,
    },
    activitySummary: {
      grievancesCount: grvCountRes.rows[0]?.c ?? 0,
      contactMessagesCount: cntCountRes.rows[0]?.c ?? 0,
    },
  };
}

module.exports = {
  createHttpError,
  parsePositiveId,
  getOverview,
  listUsers,
  getUserDetail,
  createStaffUser,
  updateUserStatus,
  resetUserTemporaryPassword,
  listBusinesses,
  getBusinessDetail,
  createBusinessAccount,
};
