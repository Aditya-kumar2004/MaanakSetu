const { pool } = require("../config/db");

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_SEARCH_LENGTH = 100;
const GRIEVANCE_STATUSES = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function buildPagination(total, page, limit) {
  const totalPages = total === 0 ? 1 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

/**
 * Parse and clamp pagination, search, and optional status filters from Express query params.
 */
function parseSupportQuery(query = {}, { allowedStatuses = null } = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : DEFAULT_PAGE;

  const rawLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), MAX_LIMIT)
    : DEFAULT_LIMIT;

  const rawSearch = typeof query.search === "string" ? query.search : query.q;
  const search = typeof rawSearch === "string" ? rawSearch.trim().slice(0, MAX_SEARCH_LENGTH) : "";

  let status = "";
  if (allowedStatuses && typeof query.status === "string" && query.status.trim()) {
    const normalized = query.status.trim().toUpperCase();
    if (normalized !== "ALL") {
      if (!allowedStatuses.includes(normalized)) {
        return {
          ok: false,
          statusCode: 400,
          message: `Invalid status filter. Allowed values: ${allowedStatuses.join(", ")}.`,
        };
      }
      status = normalized;
    }
  }

  return { ok: true, page, limit, search, status };
}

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
 * Fetch paginated contact or grievance rows joined with linked user & business metadata.
 * Admin and Officer users see all rows; other roles see only their own submissions.
 */
async function fetchSupportRecords({
  table,
  extraSelectSql,
  extraJoinSql = "",
  extraFilters = null,
  orderBySql = "t.created_at DESC, t.id DESC",
  searchColumns = [],
  reqUser,
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  search = "",
  status = "",
}) {
  const role = String(reqUser?.role || "").toUpperCase();
  const isStaff = role === "ADMIN" || role === "OFFICER";

  const params = [];
  const conditions = [];

  if (!isStaff) {
    params.push(reqUser.userId);
    const userParam = `$${params.length}`;
    conditions.push(`(
      t.user_id = ${userParam}
      OR LOWER(t.email) = (SELECT LOWER(email) FROM users WHERE id = ${userParam} LIMIT 1)
    )`);
  }

  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const searchParam = `$${params.length}`;
    const columns = [
      "t.reference_code",
      "t.full_name",
      "t.email",
      "t.mobile",
      "t.message",
      ...searchColumns,
    ];
    conditions.push(
      `(${columns.map((col) => `COALESCE(${col}, '') ILIKE ${searchParam} ESCAPE '\\'`).join(" OR ")})`,
    );
  }

  if (typeof extraFilters === "function") {
    const customClauses = extraFilters(params);
    if (Array.isArray(customClauses)) {
      conditions.push(...customClauses.filter(Boolean));
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;
  const countJoinSql = extraJoinSql ? `LEFT JOIN users u ON u.id = t.user_id ${extraJoinSql}` : "";

  const [countResult, dataResult] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM ${table} t ${countJoinSql} ${whereClause}`, params),
    pool.query(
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
      ${extraJoinSql}
      ${whereClause}
      ORDER BY ${orderBySql}
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
  ]);

  const total = countResult.rows[0]?.total ?? 0;

  return {
    items: dataResult.rows,
    pagination: buildPagination(total, page, limit),
  };
}

module.exports = {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  GRIEVANCE_STATUSES,
  escapeLikePattern,
  buildPagination,
  parseSupportQuery,
  resolveLinkedUserId,
  fetchSupportRecords,
};
