const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");
const {
  registerSchema,
  loginSchema,
  sendEmailOtpSchema,
  verifyEmailOtpSchema,
  forgotPasswordSendOtpSchema,
  forgotPasswordResetSchema,
} = require("../validators/authValidator");
const { ensureOtpTable } = require("../utils/otpTable");
const {
  sendRegistrationOtpEmail,
  sendPasswordResetOtpEmail,
  sendPasswordChangedEmail,
  getSmtpConfig,
} = require("../utils/mailer");

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 45;
const OTP_PURPOSE_REGISTER = "REGISTER";
const OTP_PURPOSE_RESET_PASSWORD = "RESET_PASSWORD";

function formatZodError(error) {
  return error.issues?.[0]?.message || "Invalid request data";
}

async function issueOtpForPurpose({ res, emailLower, fullName, purpose, sendMailFn }) {
  const latestOtp = await pool.query(
    `SELECT created_at
    FROM otp_verifications
    WHERE LOWER(email) = $1 AND purpose = $2
    ORDER BY created_at DESC
    LIMIT 1`,
    [emailLower, purpose],
  );

  if (latestOtp.rows.length > 0) {
    const elapsedSeconds = Math.floor(
      (Date.now() - new Date(latestOtp.rows[0].created_at).getTime()) / 1000,
    );
    if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
      const retryAfterSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
      return res.status(429).json({
        success: false,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
      });
    }
  }

  const smtpConfigured = getSmtpConfig().configured;
  if (!smtpConfigured && process.env.NODE_ENV === "production") {
    return res.status(503).json({
      success: false,
      message: "Email service is temporarily unavailable. Please try again later.",
    });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = await bcrypt.hash(otp, 8);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE otp_verifications
      SET consumed_at = NOW()
      WHERE LOWER(email) = $1 AND purpose = $2 AND consumed_at IS NULL`,
      [emailLower, purpose],
    );
    await client.query(
      `INSERT INTO otp_verifications (email, purpose, otp_hash, expires_at)
      VALUES ($1, $2, $3, NOW() + ($4 || ' minutes')::INTERVAL)`,
      [emailLower, purpose, otpHash, String(OTP_EXPIRY_MINUTES)],
    );
    await client.query("COMMIT");
  } catch (dbErr) {
    await client.query("ROLLBACK");
    throw dbErr;
  } finally {
    client.release();
  }

  const emailPayload = {
    to: emailLower,
    recipientName: fullName,
    otp,
    expiresMinutes: OTP_EXPIRY_MINUTES,
  };

  if (!smtpConfigured) {
    const mailResult = await sendMailFn(emailPayload);
    return res.status(200).json({
      success: true,
      email: emailLower,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      deliveryMode: mailResult.mode,
      devPreviewOtp: mailResult.devPreviewOtp,
      message: "OTP generated in local dev mode.",
    });
  }

  setImmediate(() => {
    sendMailFn(emailPayload).catch((err) => {
      console.error("[MaanakSetu Mailer] OTP delivery failed:", err?.message || err);
    });
  });

  return res.status(200).json({
    success: true,
    email: emailLower,
    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    deliveryMode: "smtp",
    message: "Please check your email ID — OTP sent.",
  });
}

async function verifyActiveOtp({ emailLower, purpose, otp }) {
  const otpResult = await pool.query(
    `SELECT id, otp_hash, attempts, max_attempts, expires_at, verification_token
    FROM otp_verifications
    WHERE LOWER(email) = $1 AND purpose = $2 AND consumed_at IS NULL
    ORDER BY created_at DESC
    LIMIT 1`,
    [emailLower, purpose],
  );

  if (otpResult.rows.length === 0) {
    return {
      ok: false,
      status: 400,
      message: "No active OTP found for this email. Please send a new OTP.",
    };
  }

  const otpRow = otpResult.rows[0];
  if (new Date(otpRow.expires_at).getTime() <= Date.now()) {
    return {
      ok: false,
      status: 400,
      message: "This OTP has expired. Please request a new OTP.",
    };
  }

  if (otpRow.attempts >= otpRow.max_attempts) {
    return {
      ok: false,
      status: 429,
      message: "Too many incorrect attempts. Please request a new OTP.",
    };
  }

  const isMatch = await bcrypt.compare(otp, otpRow.otp_hash);
  if (!isMatch) {
    await pool.query("UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = $1", [
      otpRow.id,
    ]);
    const remaining = Math.max(0, otpRow.max_attempts - (otpRow.attempts + 1));
    return {
      ok: false,
      status: 400,
      message:
        remaining > 0
          ? `Invalid OTP. ${remaining} attempt(s) remaining.`
          : "Invalid OTP. Please request a new OTP.",
    };
  }

  return { ok: true, otpRow };
}

// POST /api/auth/send-email-otp
async function sendEmailOtp(req, res) {
  const parsed = sendEmailOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const fullName = parsed.data.fullName || "";

  try {
    await ensureOtpTable();

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [emailLower],
    );
    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return await issueOtpForPurpose({
      res,
      emailLower,
      fullName,
      purpose: OTP_PURPOSE_REGISTER,
      sendMailFn: sendRegistrationOtpEmail,
    });
  } catch (error) {
    console.error("Send email OTP error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.publicMessage || "Could not send OTP to your email. Please try again.",
    });
  }
}

// POST /api/auth/verify-email-otp
async function verifyEmailOtp(req, res) {
  const parsed = verifyEmailOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const { otp } = parsed.data;

  try {
    await ensureOtpTable();

    const verified = await verifyActiveOtp({
      emailLower,
      purpose: OTP_PURPOSE_REGISTER,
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
    console.error("Verify email OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify OTP. Please try again.",
    });
  }
}

// POST /api/auth/forgot-password/send-otp
async function sendForgotPasswordOtp(req, res) {
  const parsed = forgotPasswordSendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const emailLower = parsed.data.email.toLowerCase();

  try {
    await ensureOtpTable();

    const userResult = await pool.query(
      "SELECT id, full_name, account_status FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [emailLower],
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email address.",
      });
    }

    const user = userResult.rows[0];
    if (user.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact the administrator.",
      });
    }

    return await issueOtpForPurpose({
      res,
      emailLower,
      fullName: user.full_name,
      purpose: OTP_PURPOSE_RESET_PASSWORD,
      sendMailFn: sendPasswordResetOtpEmail,
    });
  } catch (error) {
    console.error("Send forgot-password OTP error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.publicMessage || "Could not send OTP to your email. Please try again.",
    });
  }
}

// POST /api/auth/forgot-password/reset
async function resetPasswordWithOtp(req, res) {
  const parsed = forgotPasswordResetSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const { otp, newPassword } = parsed.data;

  try {
    await ensureOtpTable();

    const userResult = await pool.query(
      "SELECT id, full_name, account_status FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [emailLower],
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email address.",
      });
    }

    const user = userResult.rows[0];
    if (user.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact the administrator.",
      });
    }

    const verified = await verifyActiveOtp({
      emailLower,
      purpose: OTP_PURPOSE_RESET_PASSWORD,
      otp,
    });
    if (!verified.ok) {
      return res.status(verified.status).json({
        success: false,
        message: verified.message,
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE otp_verifications
        SET verified_at = COALESCE(verified_at, NOW()),
            consumed_at = NOW()
        WHERE id = $1`,
        [verified.otpRow.id],
      );
      await client.query(
        `UPDATE users
        SET password_hash = $1,
            updated_at = NOW()
        WHERE id = $2`,
        [passwordHash, user.id],
      );
      await client.query("COMMIT");
    } catch (dbErr) {
      await client.query("ROLLBACK");
      throw dbErr;
    } finally {
      client.release();
    }

    setImmediate(() => {
      sendPasswordChangedEmail({
        to: emailLower,
        recipientName: user.full_name,
      }).catch((err) => {
        console.error("[MaanakSetu Mailer] Password changed email failed:", err?.message || err);
      });
    });

    return res.status(200).json({
      success: true,
      email: emailLower,
      fullName: user.full_name,
      message: "Your password has been changed successfully.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update your password. Please try again.",
    });
  }
}

// POST /api/auth/register
async function registerBusiness(req, res) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const data = parsed.data;
  const emailLower = data.email.toLowerCase();

  try {
    await ensureOtpTable();
  } catch (tableErr) {
    console.error("OTP table check error:", tableErr);
    return res.status(500).json({
      success: false,
      message: "Registration service is unavailable. Please try again.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Verify Email OTP token first
    const otpCheck = await client.query(
      `SELECT id, verified_at, consumed_at, expires_at
      FROM otp_verifications
      WHERE LOWER(email) = $1
        AND purpose = $2
        AND verification_token = $3
      ORDER BY created_at DESC
      LIMIT 1
      FOR UPDATE`,
      [emailLower, OTP_PURPOSE_REGISTER, data.emailVerificationToken],
    );

    const otpRecord = otpCheck.rows[0];
    const graceWindowMs = 20 * 60 * 1000;
    if (
      !otpRecord ||
      !otpRecord.verified_at ||
      otpRecord.consumed_at ||
      new Date(otpRecord.expires_at).getTime() + graceWindowMs <= Date.now()
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Email OTP verification is required or has expired. Please verify your email.",
      });
    }

    // 2. Check duplicate email or mobile
    const existingUser = await client.query(
      "SELECT id, email, mobile FROM users WHERE LOWER(email) = $1 OR mobile = $2 LIMIT 1",
      [emailLower, data.mobile],
    );
    if (existingUser.rows.length > 0) {
      await client.query("ROLLBACK");
      const dup = existingUser.rows[0];
      const msg =
        dup.email.toLowerCase() === emailLower
          ? "An account with this email already exists."
          : "An account with this mobile number already exists.";
      return res.status(409).json({ success: false, message: msg });
    }

    // 2. Check duplicate GST / registration number (only if provided)
    if (data.gst) {
      const existingGst = await client.query(
        "SELECT id FROM businesses WHERE registration_number = $1 LIMIT 1",
        [data.gst],
      );
      if (existingGst.rows.length > 0) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "This GST / licence number is already registered.",
        });
      }
    }

    // 3. Look up BUSINESS role_id
    const roleResult = await client.query(
      "SELECT id FROM roles WHERE role_name = 'BUSINESS' LIMIT 1",
    );
    if (roleResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(500).json({
        success: false,
        message: "BUSINESS role is missing in database.",
      });
    }
    const businessRoleId = roleResult.rows[0].id;

    // 4. Hash password safely with bcryptjs
    const passwordHash = await bcrypt.hash(data.password, 10);

    // 6. Mark Email OTP as consumed and insert user with email_verified = TRUE
    await client.query("UPDATE otp_verifications SET consumed_at = NOW() WHERE id = $1", [
      otpRecord.id,
    ]);

    const userInsert = await client.query(
      `INSERT INTO users (
        role_id, full_name, email, mobile, password_hash, email_verified, account_status
      )
      VALUES ($1, $2, $3, $4, $5, TRUE, 'ACTIVE')
      RETURNING id, full_name, email, mobile, email_verified, account_status, created_at`,
      [businessRoleId, data.fullName, emailLower, data.mobile, passwordHash],
    );
    const createdUser = userInsert.rows[0];

    // 7. Insert linked business profile
    const businessInsert = await client.query(
      `INSERT INTO businesses (
        user_id, business_name, business_type, registration_number, address, state, district, pincode
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, business_name, business_type, registration_number, state, district, pincode`,
      [
        createdUser.id,
        data.businessName,
        data.businessType,
        data.gst,
        data.address,
        data.state,
        data.district,
        data.pin,
      ],
    );
    const createdBusiness = businessInsert.rows[0];

    await client.query("COMMIT");

    const reference = `MSB-2026-${String(createdBusiness.id).padStart(6, "0")}`;

    return res.status(201).json({
      success: true,
      message: "Business registered successfully.",
      reference,
      user: {
        id: createdUser.id,
        fullName: createdUser.full_name,
        email: createdUser.email,
        mobile: createdUser.mobile,
        emailVerified: createdUser.email_verified,
        role: "business",
      },
      business: createdBusiness,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  } finally {
    client.release();
  }
}

// POST /api/auth/login
async function loginUser(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const { identifier, password } = parsed.data;

  try {
    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.mobile,
        u.password_hash,
        u.account_status,
        r.role_name
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE LOWER(u.email) = LOWER($1) OR u.mobile = $1
      LIMIT 1`,
      [identifier],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/mobile or password.",
      });
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/mobile or password.",
      });
    }

    if (user.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact the administrator.",
      });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
    );

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        mobile: user.mobile,
        role: user.role_name.toLowerCase(),
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
}

// GET /api/auth/me (protected route to verify JWT)
async function getMe(req, res) {
  try {
    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.mobile,
        u.account_status,
        r.role_name,
        b.business_name,
        b.business_type,
        b.state,
        b.district
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      LEFT JOIN businesses b ON b.user_id = u.id
      WHERE u.id = $1
      LIMIT 1`,
      [req.user.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const row = result.rows[0];
    return res.json({
      success: true,
      user: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        mobile: row.mobile,
        accountStatus: row.account_status,
        role: row.role_name.toLowerCase(),
        businessName: row.business_name || null,
        businessType: row.business_type || null,
        state: row.state || null,
        district: row.district || null,
      },
    });
  } catch (error) {
    console.error("GetMe error:", error);
    return res.status(500).json({ success: false, message: "Failed to load profile." });
  }
}

module.exports = {
  registerBusiness,
  loginUser,
  getMe,
  sendEmailOtp,
  verifyEmailOtp,
  sendForgotPasswordOtp,
  resetPasswordWithOtp,
};
