const { pool } = require("../config/db");
const { contactSchema } = require("../validators/contactValidator");
const { ensureContactTable } = require("../utils/contactTable");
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

// GET /api/contact (authenticated, paginated + searchable)
async function listContactMessages(req, res) {
  const query = parseSupportQuery(req.query);
  try {
    await ensureContactTable();
    const result = await fetchSupportRecords({
      table: "contact_messages",
      extraSelectSql: "t.subject,",
      searchColumns: ["t.subject"],
      reqUser: req.user,
      page: query.page,
      limit: query.limit,
      search: query.search,
    });
    return res.json({
      success: true,
      items: result.items,
      pagination: result.pagination,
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
