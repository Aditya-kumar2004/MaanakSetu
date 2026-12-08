const crypto = require("crypto");
const { pool } = require("../config/db");
const { sendEmailOtpSchema, verifyEmailOtpSchema } = require("../validators/authValidator");
const { grievanceSchema } = require("../validators/grievanceValidator");
const { ensureGrievanceTable } = require("../utils/grievanceTable");
const { ensureOtpTable } = require("../utils/otpTable");
const { sendGrievanceOtpEmail, sendGrievanceEmails, getSmtpConfig } = require("../utils/mailer");
const {
  issueOtpForPurpose,
  verifyActiveOtp,
  consumeVerificationToken,
} = require("../utils/otpService");
const {
  GRIEVANCE_STATUSES,
  parseSupportQuery,
  resolveLinkedUserId,
  fetchSupportRecords,
} = require("../utils/supportRecords");

const OTP_PURPOSE_GRIEVANCE = "GRIEVANCE";
const GRIEVANCE_COOLDOWN_SECONDS = 60;
const GRIEVANCE_MAX_PER_HOUR = 5;

// POST /api/grievances/send-otp
async function sendGrievanceOtp(req, res) {
  const parsed = sendEmailOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues?.[0]?.message || "Enter a valid email address.",
    });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const fullName = parsed.data.fullName || "";

  try {
    await ensureOtpTable();
    return await issueOtpForPurpose({
      res,
      emailLower,
      fullName,
      purpose: OTP_PURPOSE_GRIEVANCE,
      sendMailFn: sendGrievanceOtpEmail,
    });
  } catch (error) {
    console.error("Send grievance OTP error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.publicMessage || "Could not send OTP to your email. Please try again.",
    });
  }
}

// POST /api/grievances/verify-otp
async function verifyGrievanceOtp(req, res) {
  const parsed = verifyEmailOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues?.[0]?.message || "Enter the 6-digit OTP sent to your email.",
    });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const { otp } = parsed.data;

  try {
    await ensureOtpTable();
    const verified = await verifyActiveOtp({
      emailLower,
      purpose: OTP_PURPOSE_GRIEVANCE,
      otp,
    });
    if (!verified.ok) {
      return res.status(verified.status).json({
        success: false,
        message: verified.message,
      });
    }

    const { otpRow } = verified;
    const verificationToken =
      otpRow.verification_token || crypto.randomBytes(24).toString("hex");

    await pool.query(
      `UPDATE otp_verifications
      SET verified_at = COALESCE(verified_at, NOW()),
          verification_token = $1
      WHERE id = $2`,
      [verificationToken, otpRow.id],
    );

    return res.status(200).json({
      success: true,
      verified: true,
      email: emailLower,
      verificationToken,
      message: "Email verified successfully.",
    });
  } catch (error) {
    console.error("Verify grievance OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify OTP. Please try again.",
    });
  }
}

// POST /api/grievances
async function submitGrievance(req, res) {
  const parsed = grievanceSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues?.[0]?.message || "Invalid grievance details",
    });
  }

  const data = parsed.data;
  const emailLower = data.email.toLowerCase();

  try {
    await Promise.all([ensureGrievanceTable(), ensureOtpTable()]);
  } catch (tableErr) {
    console.error("Grievance table check error:", tableErr);
    return res.status(500).json({
      success: false,
      message: "Grievance service is unavailable right now.",
    });
  }

  // Check if authenticated user matches the submitted email
  let isAccountVerified = false;
  if (req.user?.userId) {
    const authRes = await pool.query(
      "SELECT id, email, account_status FROM users WHERE id = $1 LIMIT 1",
      [req.user.userId],
    );
    const authUser = authRes.rows[0];
    if (authUser) {
      if (authUser.account_status === "SUSPENDED") {
        return res.status(403).json({
          success: false,
          message: "This account has been suspended. Contact the administrator.",
        });
      }
      isAccountVerified = authUser.email.toLowerCase() === emailLower;
    }
  }

  // Rate limit submissions per email (60s cooldown + 5/hour cap)
  const recentRes = await pool.query(
    `SELECT created_at
    FROM grievances
    WHERE LOWER(email) = $1
      AND created_at > NOW() - INTERVAL '1 hour'
    ORDER BY created_at DESC`,
    [emailLower],
  );

  if (recentRes.rows.length > 0) {
    const elapsedSeconds = Math.floor(
      (Date.now() - new Date(recentRes.rows[0].created_at).getTime()) / 1000,
    );
    if (elapsedSeconds < GRIEVANCE_COOLDOWN_SECONDS) {
      const retryAfterSeconds = GRIEVANCE_COOLDOWN_SECONDS - elapsedSeconds;
      return res.status(429).json({
        success: false,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before submitting another grievance.`,
      });
    }
    if (recentRes.rows.length >= GRIEVANCE_MAX_PER_HOUR) {
      return res.status(429).json({
        success: false,
        message: "Hourly grievance submission limit reached for this email. Please try again later.",
      });
    }
  }

  const verificationMethod = isAccountVerified ? "ACCOUNT" : "EMAIL_OTP";
  const client = await pool.connect();
  let savedId;
  let reference;
  let createdAt;
  let status;

  try {
    await client.query("BEGIN");

    if (!isAccountVerified) {
      const tokenResult = await consumeVerificationToken(client, {
        emailLower,
        purpose: OTP_PURPOSE_GRIEVANCE,
        verificationToken: data.emailVerificationToken,
      });
      if (!tokenResult.ok) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: "Please verify your email with OTP before submitting a grievance.",
        });
      }
    }

    const linkedUserId = await resolveLinkedUserId(client, {
      reqUser: req.user,
      emailLower,
    });
    const insertResult = await client.query(
      `INSERT INTO grievances (
        user_id, full_name, email, mobile, certificate_id, category, message, verification_method
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, status, created_at`,
      [
        linkedUserId,
        data.fullName,
        emailLower,
        data.mobile || null,
        data.certificateId || null,
        data.category,
        data.message,
        verificationMethod,
      ],
    );
    savedId = insertResult.rows[0].id;
    status = insertResult.rows[0].status;
    createdAt = insertResult.rows[0].created_at;
    reference = `GRV-2026-${String(savedId).padStart(6, "0")}`;

    await client.query("UPDATE grievances SET reference_code = $1 WHERE id = $2", [
      reference,
      savedId,
    ]);
    await client.query("COMMIT");
  } catch (dbErr) {
    await client.query("ROLLBACK");
    console.error("Grievance save error:", dbErr);
    return res.status(500).json({
      success: false,
      message: "Could not save your grievance. Please try again.",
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

  setImmediate(() => {
    sendGrievanceEmails({
      fullName: data.fullName,
      email: emailLower,
      mobile: data.mobile,
      certificateId: data.certificateId,
      category: data.category,
      message: data.message,
      reference,
    })
      .then((mailResult) =>
        pool.query(
          `UPDATE grievances
          SET user_email_sent = $1, admin_email_sent = $2
          WHERE id = $3`,
          [mailResult.userEmailSent, mailResult.adminEmailSent, savedId],
        ),
      )
      .catch((mailErr) => {
        console.error("Grievance background email send error:", mailErr);
      });
  });

  return res.status(201).json({
    ok: true,
    success: true,
    reference,
    submittedAt: createdAt,
    category: data.category,
    status,
    verificationMethod,
    deliveryMode: smtpConfigured ? "smtp" : "dev-fallback",
    message: smtpConfigured
      ? "Grievance recorded and confirmation email is being sent."
      : "Your grievance has been saved (local dev mode).",
  });
}

// GET /api/grievances (authenticated, paginated + searchable + status filter)
async function listGrievances(req, res) {
  const query = parseSupportQuery(req.query, { allowedStatuses: GRIEVANCE_STATUSES });
  if (!query.ok) {
    return res.status(query.statusCode).json({
      success: false,
      message: query.message,
    });
  }

  try {
    await ensureGrievanceTable();
    const result = await fetchSupportRecords({
      table: "grievances",
      extraSelectSql: "t.certificate_id, t.category, t.status, t.verification_method,",
      searchColumns: ["t.category", "t.certificate_id", "t.status"],
      reqUser: req.user,
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
    });
    return res.json({
      success: true,
      items: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("List grievances error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load grievances.",
    });
  }
}

module.exports = {
  sendGrievanceOtp,
  verifyGrievanceOtp,
  submitGrievance,
  listGrievances,
};
