const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { getSmtpConfig } = require("./mailer");

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 45;
const OTP_VERIFICATION_GRACE_MS = 20 * 60 * 1000;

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

  const insertResult = await pool.query(
    `INSERT INTO otp_verifications (email, purpose, otp_hash, expires_at)
    VALUES ($1, $2, $3, NOW() + ($4 || ' minutes')::INTERVAL)
    RETURNING id`,
    [emailLower, purpose, otpHash, String(OTP_EXPIRY_MINUTES)],
  );
  const newOtpId = insertResult.rows[0].id;

  const emailPayload = {
    to: emailLower,
    recipientName: fullName,
    otp,
    expiresMinutes: OTP_EXPIRY_MINUTES,
  };

  let mailResult;
  try {
    mailResult = await sendMailFn(emailPayload);
  } catch (mailErr) {
    await pool.query("DELETE FROM otp_verifications WHERE id = $1", [newOtpId]).catch(() => {});
    throw mailErr;
  }

  await pool.query(
    `UPDATE otp_verifications
    SET consumed_at = NOW()
    WHERE LOWER(email) = $1 AND purpose = $2 AND id <> $3 AND consumed_at IS NULL`,
    [emailLower, purpose, newOtpId],
  );

  if (!smtpConfigured) {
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

/**
 * Consume a verified single-use OTP verification token inside an open DB transaction.
 */
async function consumeVerificationToken(client, { emailLower, purpose, verificationToken }) {
  if (!verificationToken || verificationToken.length < 16) {
    return { ok: false, otpId: null };
  }

  const otpCheck = await client.query(
    `SELECT id, verified_at, consumed_at, expires_at
    FROM otp_verifications
    WHERE LOWER(email) = $1
      AND purpose = $2
      AND verification_token = $3
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE`,
    [emailLower, purpose, verificationToken],
  );

  const otpRecord = otpCheck.rows[0];
  if (
    !otpRecord ||
    !otpRecord.verified_at ||
    otpRecord.consumed_at ||
    new Date(otpRecord.expires_at).getTime() + OTP_VERIFICATION_GRACE_MS <= Date.now()
  ) {
    return { ok: false, otpId: null };
  }

  await client.query("UPDATE otp_verifications SET consumed_at = NOW() WHERE id = $1", [
    otpRecord.id,
  ]);
  return { ok: true, otpId: otpRecord.id };
}

module.exports = {
  OTP_EXPIRY_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
  issueOtpForPurpose,
  verifyActiveOtp,
  consumeVerificationToken,
};
