const { pool } = require("../config/db");
const { contactSchema } = require("../validators/contactValidator");
const { ensureContactTable } = require("../utils/contactTable");
const { ensureAdminTables } = require("../utils/adminTables");
const { sendContactEmails, getSmtpConfig } = require("../utils/mailer");
const {
  parseSupportQuery,
  resolveLinkedUserId,
  fetchSupportRecords,
} = require("../utils/supportRecords");

// POST /api/contact
async function submitContact(req, res) {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues?.[0]?.message || "Invalid contact form details",
    });
  }

  const data = parsed.data;
  const emailLower = data.email.toLowerCase();

  try {
    await ensureContactTable();
  } catch (tableErr) {
    console.error("Contact table check error:", tableErr);
    return res.status(500).json({
      success: false,
      message: "Contact service is unavailable right now.",
    });
  }

  const client = await pool.connect();
  let savedId;
  let reference;
  let createdAt;

  try {
    await client.query("BEGIN");
    const linkedUserId = await resolveLinkedUserId(client, {
      reqUser: req.user,
      emailLower,
    });
    const insertResult = await client.query(
      `INSERT INTO contact_messages (user_id, full_name, email, mobile, subject, message)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, created_at`,
      [linkedUserId, data.fullName, emailLower, data.mobile || null, data.subject, data.message],
    );
    savedId = insertResult.rows[0].id;
    createdAt = insertResult.rows[0].created_at;
    reference = `MSC-2026-${String(savedId).padStart(6, "0")}`;

    await client.query("UPDATE contact_messages SET reference_code = $1 WHERE id = $2", [
      reference,
      savedId,
    ]);
    await client.query("COMMIT");
  } catch (dbErr) {
    await client.query("ROLLBACK");
    console.error("Contact save error:", dbErr);
    return res.status(500).json({
      success: false,
      message: "Could not save your message. Please try again.",
    });
  } finally {
    client.release();
  }

  const smtpConfigured = getSmtpConfig().configured;
  if (!smtpConfigured && process.env.NODE_ENV === "production") {
    return res.status(503).json({
      success: false,
      reference,
      message: "Email service is temporarily unavailable. Please try again later.",
    });
  }

  // Send user greeting + portal notification in background so UI responds immediately
  setImmediate(() => {
    sendContactEmails({
      fullName: data.fullName,
      email: emailLower,
      mobile: data.mobile,
      subject: data.subject,
      message: data.message,
      reference,
    })
      .then((mailResult) =>
        pool.query(
          `UPDATE contact_messages
          SET user_email_sent = $1, admin_email_sent = $2
          WHERE id = $3`,
          [mailResult.userEmailSent, mailResult.adminEmailSent, savedId],
        ),
      )
      .catch((mailErr) => {
        console.error("Contact background email send error:", mailErr);
      });
  });

  return res.status(201).json({
    ok: true,
    success: true,
    reference,
    submittedAt: createdAt,
    subject: data.subject,
    deliveryMode: smtpConfigured ? "smtp" : "dev-fallback",
    message: smtpConfigured
      ? "Message submitted and confirmation email is being sent."
      : "Your message has been saved (local dev mode).",
  });
}

const CONTACT_REPLY_STATUSES = ["ALL", "PENDING", "REPLIED"];
const CONTACT_SORT_MAP = {
  newest: "t.created_at DESC, t.id DESC",
  oldest: "t.created_at ASC, t.id ASC",
  pending_first:
    "(CASE WHEN COALESCE(cr.reply_count, 0) = 0 THEN 0 ELSE 1 END) ASC, t.created_at DESC, t.id DESC",
  replied_first:
    "(CASE WHEN COALESCE(cr.reply_count, 0) > 0 THEN 0 ELSE 1 END) ASC, cr.last_replied_at DESC NULLS LAST, t.created_at DESC, t.id DESC",
  name_asc: "LOWER(t.full_name) ASC, t.created_at DESC, t.id DESC",
  subject_asc: "LOWER(t.subject) ASC, t.created_at DESC, t.id DESC",
};

// GET /api/contact (authenticated, paginated + searchable + filterable + sortable)
async function listContactMessages(req, res) {
  const query = parseSupportQuery(req.query);
  const rawStatus = String(req.query.status || "ALL")
    .trim()
    .toUpperCase();
  if (!CONTACT_REPLY_STATUSES.includes(rawStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status filter. Allowed values: ALL, PENDING, REPLIED.",
    });
  }

  const rawSubject = typeof req.query.subject === "string" ? req.query.subject.trim() : "";
  const subjectFilter = rawSubject && rawSubject !== "ALL" ? rawSubject.slice(0, 200) : "";

  const sortKey = String(req.query.sort || "newest")
    .trim()
    .toLowerCase();
  const orderBySql = CONTACT_SORT_MAP[sortKey] || CONTACT_SORT_MAP.newest;

  const role = String(req.user?.role || "").toUpperCase();
  const isStaff = role === "ADMIN" || role === "OFFICER";

  try {
    await ensureContactTable();
    await ensureAdminTables();

    const replyJoinSql = `
        LEFT JOIN (
          SELECT
            contact_message_id,
            COUNT(*)::int AS reply_count,
            MAX(created_at) AS last_replied_at
          FROM contact_replies
          GROUP BY contact_message_id
        ) cr ON cr.contact_message_id = t.id`;

    const scopeParams = isStaff ? [] : [req.user.userId];
    const scopeWhere = isStaff
      ? ""
      : `WHERE (t.user_id = $1 OR LOWER(t.email) = (SELECT LOWER(email) FROM users WHERE id = $1 LIMIT 1))`;

    const [result, summaryRes, subjectsRes] = await Promise.all([
      fetchSupportRecords({
        table: "contact_messages",
        extraSelectSql:
          "t.subject, COALESCE(cr.reply_count, 0)::int AS reply_count, cr.last_replied_at,",
        extraJoinSql: replyJoinSql,
        extraFilters: (params) => {
          const clauses = [];
          if (rawStatus === "REPLIED") {
            clauses.push("COALESCE(cr.reply_count, 0) > 0");
          } else if (rawStatus === "PENDING") {
            clauses.push("COALESCE(cr.reply_count, 0) = 0");
          }
          if (subjectFilter) {
            params.push(subjectFilter);
            clauses.push(`LOWER(COALESCE(t.subject, '')) = LOWER($${params.length})`);
          }
          return clauses;
        },
        orderBySql,
        searchColumns: ["t.subject"],
        reqUser: req.user,
        page: query.page,
        limit: query.limit,
        search: query.search,
      }),
      pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE COALESCE(cr.reply_count, 0) > 0)::int AS replied,
           COUNT(*) FILTER (WHERE COALESCE(cr.reply_count, 0) = 0)::int AS pending
         FROM contact_messages t
         ${replyJoinSql}
         ${scopeWhere}`,
        scopeParams,
      ),
      pool.query(
        `SELECT DISTINCT TRIM(subject) AS subject
         FROM contact_messages t
         ${scopeWhere ? `${scopeWhere} AND` : "WHERE"} NULLIF(TRIM(subject), '') IS NOT NULL
         ORDER BY TRIM(subject) ASC`,
        scopeParams,
      ),
    ]);

    const sRow = summaryRes.rows[0] || {};
    return res.json({
      success: true,
      items: result.items,
      pagination: result.pagination,
      summary: {
        total: sRow.total ?? 0,
        replied: sRow.replied ?? 0,
        pending: sRow.pending ?? 0,
      },
      subjects: subjectsRes.rows.map((r) => r.subject),
    });
  } catch (error) {
    console.error("List contact messages error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load contact messages.",
    });
  }
}

module.exports = { submitContact, listContactMessages };
