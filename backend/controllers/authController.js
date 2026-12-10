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
  changePasswordSchema,
  updateProfileSchema,
} = require("../validators/authValidator");
const { ensureOtpTable } = require("../utils/otpTable");
const { ensureAdminTables } = require("../utils/adminTables");
const { writeAudit, extractRequestIp } = require("../utils/audit");
const {
  sendRegistrationOtpEmail,
  sendPasswordResetOtpEmail,
  sendPasswordChangedEmail,
} = require("../utils/mailer");
const {
  issueOtpForPurpose,
  verifyActiveOtp,
  consumeVerificationToken,
} = require("../utils/otpService");

const OTP_PURPOSE_REGISTER = "REGISTER";
const OTP_PURPOSE_RESET_PASSWORD = "RESET_PASSWORD";

function formatZodError(error) {
  return error.issues?.[0]?.message || "Invalid request data";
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
    const tokenResult = await consumeVerificationToken(client, {
      emailLower,
      purpose: OTP_PURPOSE_REGISTER,
      verificationToken: data.emailVerificationToken,
    });
    if (!tokenResult.ok) {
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

    // 6. Insert user with email_verified = TRUE (OTP already consumed above)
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
    await ensureAdminTables();
    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.mobile,
        u.password_hash,
        u.account_status,
        u.email_verified,
        u.must_change_password,
        u.avatar_url,
        u.admin_settings,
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

    await pool.query("UPDATE users SET last_login_at = NOW() WHERE id = $1", [user.id]);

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
        emailVerified: Boolean(user.email_verified),
        avatarUrl: user.avatar_url || null,
        adminSettings: user.admin_settings || {},
        mustChangePassword: Boolean(user.must_change_password),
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

// GET /api/auth/me (protected route to verify JWT and hydrate full profile)
async function getMe(req, res) {
  try {
    await ensureAdminTables();
    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.mobile,
        u.account_status,
        u.email_verified,
        u.must_change_password,
        u.avatar_url,
        u.admin_settings,
        u.last_login_at,
        u.created_at,
        r.role_name,
        b.business_name,
        b.business_type,
        b.state,
        b.district,
        sp.employee_id,
        sp.designation,
        sp.department,
        sp.state AS staff_state,
        sp.district AS staff_district,
        sp.test_centre_id,
        tc.name AS test_centre_name
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      LEFT JOIN businesses b ON b.user_id = u.id
      LEFT JOIN staff_profiles sp ON sp.user_id = u.id
      LEFT JOIN test_centres tc ON tc.id = sp.test_centre_id
      WHERE u.id = $1
      LIMIT 1`,
      [req.user.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const row = result.rows[0];
    if (row.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact the administrator.",
      });
    }

    return res.json({
      success: true,
      user: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        mobile: row.mobile,
        accountStatus: row.account_status,
        emailVerified: Boolean(row.email_verified),
        mustChangePassword: Boolean(row.must_change_password),
        avatarUrl: row.avatar_url || null,
        adminSettings: row.admin_settings || {},
        lastLoginAt: row.last_login_at,
        createdAt: row.created_at,
        role: row.role_name.toLowerCase(),
        businessName: row.business_name || null,
        businessType: row.business_type || null,
        state: row.state || null,
        district: row.district || null,
        staffProfile: row.employee_id
          ? {
              employeeId: row.employee_id,
              designation: row.designation,
              department: row.department,
              state: row.staff_state,
              district: row.staff_district,
              testCentreId: row.test_centre_id,
              testCentreName: row.test_centre_name || null,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("GetMe error:", error);
    return res.status(500).json({ success: false, message: "Failed to load profile." });
  }
}

// POST /api/auth/change-password (authenticated user updates password & clears must_change_password)
async function changePassword(req, res) {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: "New password must be different from your current password.",
    });
  }

  try {
    const userRes = await pool.query(
      `SELECT id, full_name, email, password_hash, account_status, role_name
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [req.user.userId],
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Account not found." });
    }

    const user = userRes.rows[0];
    if (user.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact the administrator.",
      });
    }

    const matchesCurrent = await bcrypt.compare(currentPassword, user.password_hash);
    if (!matchesCurrent) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE users
         SET password_hash = $1,
             must_change_password = FALSE,
             updated_at = NOW()
         WHERE id = $2`,
        [newHash, user.id],
      );
      await writeAudit(client, {
        actorUserId: user.id,
        actorRole: user.role_name,
        action: "CHANGE_PASSWORD",
        entityType: "USER",
        entityId: user.id,
        metadata: { email: user.email },
        ipAddress: extractRequestIp(req),
      });
      await client.query("COMMIT");
    } catch (dbErr) {
      await client.query("ROLLBACK");
      throw dbErr;
    } finally {
      client.release();
    }

    setImmediate(() => {
      sendPasswordChangedEmail({
        to: user.email,
        recipientName: user.full_name,
      }).catch((err) => {
        console.error("[MaanakSetu Mailer] Password change confirmation failed:", err?.message || err);
      });
    });

    return res.json({
      success: true,
      mustChangePassword: false,
      message: "Password updated successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not change password. Please try again.",
    });
  }
}

// PATCH /api/auth/profile (authenticated user updates profile details, avatar, or admin settings)
async function updateProfile(req, res) {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: formatZodError(parsed.error),
    });
  }

  await ensureAdminTables();
  const {
    fullName,
    mobile,
    designation,
    department,
    state,
    district,
    avatarUrl,
    adminSettings,
  } = parsed.data;
  const hasAvatarUpdate = avatarUrl !== undefined;
  const nextAvatarValue = hasAvatarUpdate ? (avatarUrl || null) : null;
  const hasSettingsUpdate = adminSettings !== undefined && Object.keys(adminSettings).length > 0;
  const onlySettingsUpdated =
    hasSettingsUpdate &&
    !fullName &&
    !mobile &&
    !designation &&
    !department &&
    !state &&
    !district &&
    !hasAvatarUpdate;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const curRes = await client.query(
      "SELECT id, role_name FROM users WHERE id = $1 LIMIT 1 FOR UPDATE",
      [req.user.userId],
    );
    if (curRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, message: "Account not found." });
    }
    const roleName = curRes.rows[0].role_name;

    if (mobile) {
      const dupMob = await client.query(
        "SELECT id FROM users WHERE mobile = $1 AND id <> $2 LIMIT 1",
        [mobile, req.user.userId],
      );
      if (dupMob.rows.length > 0) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Another account already uses this mobile number.",
        });
      }
    }

    await client.query(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           mobile = COALESCE($2, mobile),
           avatar_url = CASE WHEN $3::boolean THEN $4 ELSE avatar_url END,
           admin_settings = CASE WHEN $5::boolean THEN COALESCE(admin_settings, '{}'::jsonb) || $6::jsonb ELSE admin_settings END,
           updated_at = NOW()
       WHERE id = $7`,
      [
        fullName || null,
        mobile || null,
        hasAvatarUpdate,
        nextAvatarValue,
        hasSettingsUpdate,
        JSON.stringify(adminSettings || {}),
        req.user.userId,
      ],
    );

    if (designation || department || state || district) {
      await client.query(
        `UPDATE staff_profiles
         SET designation = COALESCE($1, designation),
             department = COALESCE($2, department),
             state = COALESCE($3, state),
             district = COALESCE($4, district),
             updated_at = NOW()
         WHERE user_id = $5`,
        [
          designation || null,
          department || null,
          state || null,
          district || null,
          req.user.userId,
        ],
      );
    }

    await writeAudit(client, {
      actorUserId: req.user.userId,
      actorRole: roleName,
      action: onlySettingsUpdated ? "UPDATE_ADMIN_SETTINGS" : "UPDATE_PROFILE",
      entityType: "USER",
      entityId: req.user.userId,
      metadata: {
        ...(fullName ? { fullName } : {}),
        ...(designation ? { designation } : {}),
        ...(department ? { department } : {}),
        ...(state ? { state } : {}),
        ...(district ? { district } : {}),
        ...(hasAvatarUpdate ? { avatarUpdated: Boolean(nextAvatarValue), avatarRemoved: !nextAvatarValue } : {}),
        ...(hasSettingsUpdate ? { settingsUpdated: Object.keys(adminSettings) } : {}),
      },
      ipAddress: extractRequestIp(req),
    });

    await client.query("COMMIT");
    return res.json({
      success: true,
      message: onlySettingsUpdated
        ? "Admin dashboard settings saved."
        : hasAvatarUpdate && !fullName && !mobile && !designation && !department && !state && !district
          ? nextAvatarValue
            ? "Profile photo updated successfully."
            : "Profile photo removed."
          : "Profile updated successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update profile. Please try again.",
    });
  } finally {
    client.release();
  }
}

module.exports = {
  registerBusiness,
  loginUser,
  getMe,
  changePassword,
  updateProfile,
  sendEmailOtp,
  verifyEmailOtp,
  sendForgotPasswordOtp,
  resetPasswordWithOtp,
};
