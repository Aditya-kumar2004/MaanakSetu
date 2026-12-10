const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const LOCKUP_LOGO_PATH = path.resolve(
  __dirname,
  "../../frontend/public/images/ministry-maanaksetu-lockup.png",
);
const HEADER_LOGO_CID = "maanaksetu-header-logo";

let cachedTransporter = null;
let cachedConfigKey = null;
let cachedLogoBuffer;
let warnedFromMismatchKey = null;

function resolveSenderAddress({ rawFrom, host, user }) {
  const trimmedFrom = (rawFrom || "").trim();
  const isGmail = host.toLowerCase() === "smtp.gmail.com";

  if (!trimmedFrom) {
    return user ? `MaanakSetu Portal <${user}>` : "";
  }

  const angleMatch = trimmedFrom.match(/^(.*)<([^>]+)>$/);
  const displayName = angleMatch
    ? angleMatch[1].trim().replace(/^["']|["']$/g, "").trim()
    : "";
  const fromEmail = angleMatch ? angleMatch[2].trim() : trimmedFrom;

  if (
    isGmail &&
    user &&
    fromEmail &&
    fromEmail.toLowerCase() !== user.toLowerCase() &&
    process.env.SMTP_ALLOW_ALIAS_FROM !== "true"
  ) {
    const mismatchKey = `${user.toLowerCase()}|${fromEmail.toLowerCase()}`;
    if (warnedFromMismatchKey !== mismatchKey) {
      warnedFromMismatchKey = mismatchKey;
      console.warn(
        `[MaanakSetu Mailer] SMTP_FROM (${fromEmail}) differs from Gmail SMTP_USER (${user}). Using ${user} as sender so Gmail does not block or spam-filter the message.`,
      );
    }
    return `${displayName || "MaanakSetu Portal"} <${user}>`;
  }

  return trimmedFrom;
}

function getSmtpConfig() {
  const user = (process.env.SMTP_USER || "").trim();
  const host = (process.env.SMTP_HOST || (user ? "smtp.gmail.com" : "")).trim();
  const rawPass = (process.env.SMTP_PASS || "").trim();
  const pass = host.toLowerCase() === "smtp.gmail.com" ? rawPass.replace(/\s+/g, "") : rawPass;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from = resolveSenderAddress({
    rawFrom: process.env.SMTP_FROM,
    host,
    user,
  });
  const contactReceiver = (process.env.CONTACT_RECEIVER_EMAIL || user || "").trim();

  const hasAuth = Boolean(user && pass);
  const hasHost = Boolean(host);
  const configured = hasAuth || Boolean(process.env.SMTP_HOST && !user && !pass);

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    contactReceiver,
    configured,
    hasAuth,
    hasHost,
  };
}

function resetTransporter() {
  if (cachedTransporter && typeof cachedTransporter.close === "function") {
    cachedTransporter.close();
  }
  cachedTransporter = null;
  cachedConfigKey = null;
}

function getTransporter(config) {
  const passDigest = config.pass
    ? crypto.createHash("sha256").update(config.pass).digest("hex").slice(0, 12)
    : "";
  const configKey = `${config.host}:${config.port}:${config.secure}:${config.user}:${passDigest}`;
  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  resetTransporter();

  const transportOptions = {
    host: config.host,
    port: config.port,
    secure: config.secure,
    family: 4,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  };

  if (config.hasAuth) {
    transportOptions.auth = {
      user: config.user,
      pass: config.pass,
    };
  }

  cachedTransporter = nodemailer.createTransport(transportOptions);
  cachedConfigKey = configKey;
  return cachedTransporter;
}

function isTransientTransportError(err) {
  if (!err) return false;
  if (err.code === "EAUTH" || err.responseCode === 535) return false;
  return ["ECONNRESET", "ETIMEDOUT", "ESOCKET", "ECONNECTION", "EPIPE"].includes(err.code);
}

function getHeaderLogoBuffer() {
  if (cachedLogoBuffer !== undefined) return cachedLogoBuffer;
  try {
    cachedLogoBuffer = fs.existsSync(LOCKUP_LOGO_PATH) ? fs.readFileSync(LOCKUP_LOGO_PATH) : null;
  } catch {
    cachedLogoBuffer = null;
  }
  return cachedLogoBuffer;
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getHeaderAttachments() {
  const content = getHeaderLogoBuffer();
  if (!content) return [];
  return [
    {
      filename: "ministry-maanaksetu-logo.png",
      content,
      contentType: "image/png",
      cid: HEADER_LOGO_CID,
    },
  ];
}

function buildBrandedEmailHtml({ title, subtitle, bodyHtml, footerNote, hasLogo }) {
  const logoSection = hasLogo
    ? `
      <tr>
        <td class="email-logo-wrap" style="background: #ffffff; padding: 16px 24px; text-align: center; border-bottom: 1px solid #e2e8f0;">
          <img
            src="cid:${HEADER_LOGO_CID}"
            alt="Ministry of Consumer Affairs, Food and Public Distribution | MaanakSetu - Trust in Every Measurement"
            style="width: 100%; max-width: 410px; height: auto; display: block; margin: 0 auto;"
          />
        </td>
      </tr>
    `
    : "";

  const resolvedFooter = escapeHtml(
    footerNote ||
      "MaanakSetu – Trust in Every Measurement | Department of Consumer Affairs (Legal Metrology Portal)",
  );

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
    <title>${escapeHtml(title)}</title>
    <style>
      body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      img { -ms-interpolation-mode: bicubic; border: 0; height: auto; outline: none; text-decoration: none; }
      .email-break { word-break: break-word; overflow-wrap: anywhere; }
      @media only screen and (max-width: 600px) {
        .email-shell { padding: 12px 8px !important; }
        .email-card { border-radius: 10px !important; }
        .email-logo-wrap { padding: 12px 14px !important; }
        .email-header { padding: 16px !important; }
        .email-pad { padding: 18px 16px !important; }
        .email-footer { padding: 12px 16px !important; }
        .email-title { font-size: 16px !important; }
        .email-kv-table, .email-kv-table tbody, .email-kv-table tr {
          display: block !important;
          width: 100% !important;
        }
        .email-kv-label {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
          border-bottom: none !important;
          padding: 8px 12px 2px !important;
          font-size: 11px !important;
        }
        .email-kv-val {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
          padding: 2px 12px 10px !important;
        }
        .otp-code {
          font-size: 22px !important;
          letter-spacing: 4px !important;
        }
        .temp-pwd {
          font-size: 15px !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width: 100%; background-color: #f1f5f9; border-collapse: collapse;">
      <tr>
        <td align="center" class="email-shell" style="padding: 20px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-card" style="width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; overflow: hidden; border-collapse: collapse;">
            <tr>
              <td style="padding: 0;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse: collapse; width: 100%;">
                  <tr>
                    <td width="34%" height="4" style="background: #f58220; font-size: 0; line-height: 0;">&nbsp;</td>
                    <td width="32%" height="4" style="background: #ffffff; font-size: 0; line-height: 0;">&nbsp;</td>
                    <td width="34%" height="4" style="background: #138a3d; font-size: 0; line-height: 0;">&nbsp;</td>
                  </tr>
                </table>
              </td>
            </tr>
            ${logoSection}
            <tr>
              <td class="email-header" style="background: #001c5c; color: #ffffff; padding: 18px 24px;">
                <h2 class="email-title" style="margin: 0; font-size: 18px; line-height: 1.3; color: #ffffff;">${escapeHtml(title)}</h2>
                <p style="margin: 4px 0 0; font-size: 12px; color: #cbd5e1;">${escapeHtml(subtitle)}</p>
              </td>
            </tr>
            <tr>
              <td class="email-pad email-break" style="padding: 24px; background: #ffffff; color: #0f172a; font-size: 14px; line-height: 1.6; word-break: break-word; overflow-wrap: anywhere;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td class="email-footer" style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 24px; font-size: 12px; color: #475569; line-height: 1.5;">
                ${resolvedFooter}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendMailWithFallback({ to, replyTo, subject, text, html, devTag }) {
  const config = getSmtpConfig();

  if (!config.configured) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "[MaanakSetu Mailer] Missing SMTP_HOST/SMTP_USER/SMTP_PASS configuration in backend/.env.",
      );
      const err = new Error("Email service is temporarily unavailable. Please try again later.");
      err.statusCode = 503;
      err.publicMessage = err.message;
      throw err;
    }

    console.log(`[MaanakSetu DEV ${devTag}] To: ${to} | Subject: ${subject}`);
    return {
      mode: "dev-fallback",
      sent: false,
    };
  }

  const attachments = getHeaderAttachments();
  const mailOptions = {
    from: config.from || config.user || "no-reply@maanaksetu.local",
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text,
    html,
    attachments,
  };

  try {
    let info;
    try {
      info = await getTransporter(config).sendMail(mailOptions);
    } catch (firstErr) {
      if (!isTransientTransportError(firstErr)) throw firstErr;
      resetTransporter();
      info = await getTransporter(config).sendMail(mailOptions);
    }

    if (
      Array.isArray(info.rejected) &&
      info.rejected.length > 0 &&
      (!info.accepted || info.accepted.length === 0)
    ) {
      throw new Error(`SMTP server rejected recipient(s): ${info.rejected.join(", ")}`);
    }

    return {
      mode: "smtp",
      sent: true,
      messageId: info.messageId,
    };
  } catch (mailError) {
    if (mailError && (mailError.code === "EAUTH" || mailError.responseCode === 535)) {
      console.error(
        "[MaanakSetu Mailer] SMTP authentication failed. Verify SMTP_USER and use a 16-character Google App Password in SMTP_PASS (and restart the backend server after editing .env).",
      );
    } else {
      console.error("[MaanakSetu Mailer] Email send error:", mailError?.message || mailError);
    }
    const publicErr = new Error(
      "Unable to send email right now. Please try again in a few minutes.",
    );
    publicErr.statusCode = 502;
    publicErr.publicMessage = publicErr.message;
    throw publicErr;
  }
}

async function sendOtpEmail({
  to,
  recipientName,
  otp,
  expiresMinutes = 10,
  subject,
  title,
  leadText,
  leadHtml,
  greetingFallback = "User",
  devTag,
}) {
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const safeGreeting = escapeHtml(recipientName || greetingFallback);
  const plainGreeting = recipientName || greetingFallback;

  const text = [
    `Namaste ${plainGreeting},`,
    "",
    `${leadText} ${otp}`,
    `This OTP is valid for ${expiresMinutes} minutes.`,
    "",
    "Do not share this OTP with anyone.",
    "",
    "Regards,",
    "MaanakSetu - Ministry of Consumer Affairs Legal Metrology Portal",
  ].join("\n");

  const html = buildBrandedEmailHtml({
    title,
    subtitle: "MaanakSetu – Trust in Every Measurement",
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste ${safeGreeting},</p>
      <p style="margin: 0 0 16px;">${leadHtml}</p>
      <div style="background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 10px; padding: 16px; text-align: center; margin: 0 0 16px;">
        <span class="otp-code email-break" style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #001c5c; display: inline-block; max-width: 100%;">${escapeHtml(otp)}</span>
      </div>
      <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">
        This OTP expires in <strong>${expiresMinutes} minutes</strong>. Please do not share it with anyone.
      </p>
      <p style="margin: 14px 0 0; font-size: 12px; color: #64748b;">
        If you did not request this, you may safely ignore this email.
      </p>
    `,
  });

  const result = await sendMailWithFallback({
    to,
    subject,
    text,
    html,
    devTag: `${devTag} (Code: ${otp})`,
  });

  if (result.mode === "dev-fallback") {
    return {
      ...result,
      devPreviewOtp: otp,
    };
  }
  return result;
}

async function sendRegistrationOtpEmail({ to, recipientName, otp, expiresMinutes = 10 }) {
  return sendOtpEmail({
    to,
    recipientName,
    otp,
    expiresMinutes,
    subject: `${otp} is your MaanakSetu Email Verification OTP`,
    title: "Email Verification OTP",
    leadText: "Your One-Time Password (OTP) for MaanakSetu business registration is:",
    leadHtml:
      "Use the One-Time Password (OTP) below to verify your email address for MaanakSetu business registration:",
    greetingFallback: "Applicant",
    devTag: "Email OTP",
  });
}

async function sendPasswordResetOtpEmail({ to, recipientName, otp, expiresMinutes = 10 }) {
  return sendOtpEmail({
    to,
    recipientName,
    otp,
    expiresMinutes,
    subject: `${otp} is your MaanakSetu Password Reset OTP`,
    title: "Password Reset Verification OTP",
    leadText: "Your One-Time Password (OTP) to reset your MaanakSetu password is:",
    leadHtml:
      "Use the One-Time Password (OTP) below to verify your request and update your MaanakSetu password:",
    greetingFallback: "User",
    devTag: "Reset Password OTP",
  });
}

async function sendGrievanceOtpEmail({ to, recipientName, otp, expiresMinutes = 10 }) {
  return sendOtpEmail({
    to,
    recipientName,
    otp,
    expiresMinutes,
    subject: `${otp} is your MaanakSetu Grievance Verification OTP`,
    title: "Grievance Email Verification OTP",
    leadText: "Your One-Time Password (OTP) to verify your email for MaanakSetu grievance submission is:",
    leadHtml:
      "Use the One-Time Password (OTP) below to verify your email address and lodge your grievance on MaanakSetu:",
    greetingFallback: "Citizen",
    devTag: "Grievance OTP",
  });
}

async function sendPasswordChangedEmail({ to, recipientName }) {
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const safeName = escapeHtml(recipientName || "User");
  const plainName = recipientName || "User";
  const subject = "Your MaanakSetu Password Has Been Changed";

  const text = [
    `Namaste ${plainName},`,
    "",
    "Warm greetings from MaanakSetu – Trust in Every Measurement!",
    "Your MaanakSetu account password was changed successfully.",
    "You can now sign in with your updated password.",
    "",
    "If you did not make this change, please contact support immediately.",
    "",
    "Regards,",
    "MaanakSetu Support Desk",
  ].join("\n");

  const html = buildBrandedEmailHtml({
    title: "Password Changed Successfully",
    subtitle: "Account Security Confirmation",
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 14px;">
        Warm greetings from <strong>MaanakSetu – Trust in Every Measurement</strong>! Your account password has been updated successfully.
      </p>
      <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 4px solid #138a3d; border-radius: 10px; padding: 14px 16px; margin: 0 0 16px; color: #065f46;">
        <strong>Status:</strong> Password updated securely. You may now sign in with your new credentials.
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b;">
        If you did not initiate this password reset, please reach out to MaanakSetu support right away.
      </p>
    `,
  });

  return sendMailWithFallback({
    to,
    subject,
    text,
    html,
    devTag: "Password Changed Greeting",
  });
}

async function sendTemporaryPasswordEmail({
  to,
  recipientName,
  role,
  tempPassword,
  isReset = false,
}) {
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const safeName = escapeHtml(recipientName || "Official");
  const plainName = recipientName || "Official";
  const safeRole = escapeHtml(role || "STAFF");
  const actionLabel = isReset ? "Password Reset" : "Account Provisioned";
  const subject = isReset
    ? "Your MaanakSetu Temporary Password Reset"
    : `Welcome to MaanakSetu — Your ${role} Account Credentials`;

  const text = [
    `Namaste ${plainName},`,
    "",
    isReset
      ? "An administrator has reset your MaanakSetu account password."
      : `An administrator has provisioned your MaanakSetu portal account (Role: ${role}).`,
    `Temporary password: ${tempPassword}`,
    "",
    "You will be required to change this password immediately when you log in.",
    "",
    "Regards,",
    "MaanakSetu Administration",
  ].join("\n");

  const html = buildBrandedEmailHtml({
    title: actionLabel,
    subtitle: "MaanakSetu Official Portal Access",
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 14px;">
        ${
          isReset
            ? "An administrator has reset your MaanakSetu portal password."
            : `An administrator has created your MaanakSetu portal account for role <strong>${safeRole}</strong>.`
        }
      </p>
      <div style="background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 10px; padding: 14px 16px; margin: 0 0 16px;">
        <p style="margin: 0 0 4px; font-size: 12px; color: #475569;">Temporary Password</p>
        <p class="temp-pwd email-break" style="margin: 0; font-family: monospace; font-size: 18px; font-weight: 700; color: #1f2a6b; word-break: break-all; overflow-wrap: anywhere;">${escapeHtml(tempPassword)}</p>
      </div>
      <p style="margin: 0; font-size: 13px; color: #475569;">
        For security, you will be prompted to set a new personal password on your next sign-in.
      </p>
    `,
  });

  // Never log raw passwords in console tags
  return sendMailWithFallback({
    to,
    subject,
    text,
    html,
    devTag: isReset ? "Staff Temp Password Reset" : "Staff Account Credentials",
  });
}

async function sendGrievanceStatusEmail({
  to,
  recipientName,
  reference,
  oldStatus,
  newStatus,
  remarks,
}) {
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const safeName = escapeHtml(recipientName || "Citizen");
  const plainName = recipientName || "Citizen";
  const safeRef = escapeHtml(reference);
  const subject = `MaanakSetu Grievance Update (${reference}: ${newStatus})`;

  const text = [
    `Namaste ${plainName},`,
    "",
    `Your grievance ${reference} status has been updated from ${oldStatus} to ${newStatus}.`,
    `Officer/Admin Remarks: ${remarks}`,
    "",
    "Regards,",
    "MaanakSetu Grievance Redressal Desk",
  ].join("\n");

  const html = buildBrandedEmailHtml({
    title: "Grievance Status Updated",
    subtitle: `Reference ${reference}`,
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 14px;">
        The status of your grievance <strong>${safeRef}</strong> has been updated by the administration desk:
      </p>
      <table role="presentation" class="email-kv-table" width="100%" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; margin: 0 0 14px;">
        <tr>
          <td class="email-kv-label" style="padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: 600; width: 38%;">Previous Status</td>
          <td class="email-kv-val email-break" style="padding: 8px 10px; border: 1px solid #e2e8f0; word-break: break-word;">${escapeHtml(oldStatus)}</td>
        </tr>
        <tr>
          <td class="email-kv-label" style="padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: 600;">New Status</td>
          <td class="email-kv-val email-break" style="padding: 8px 10px; border: 1px solid #e2e8f0; font-weight: 700; color: #1f2a6b; word-break: break-word;">${escapeHtml(newStatus)}</td>
        </tr>
      </table>
      <p style="margin: 0 0 6px; font-weight: 700; color: #1f2a6b;">Remarks:</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #f28c28; border-radius: 8px; padding: 12px 14px; color: #0f172a;">
        ${escapeHtml(remarks).replace(/\r?\n/g, "<br />")}
      </div>
    `,
  });

  return sendMailWithFallback({
    to,
    subject,
    text,
    html,
    devTag: `Grievance Status -> ${newStatus} (${reference})`,
  });
}

async function sendContactReplyEmail({
  to,
  recipientName,
  reference,
  originalSubject,
  originalMessage,
  replySubject,
  replyMessage,
  repliedByName,
}) {
  const config = getSmtpConfig();
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const plainName = recipientName || "Citizen";
  const safeName = escapeHtml(plainName);
  const safeRef = escapeHtml(reference || "N/A");
  const safeOrigSubject = escapeHtml(originalSubject || "General Enquiry");
  const safeOrigMessageHtml = escapeHtml(originalMessage || "").replace(/\r?\n/g, "<br />");
  const safeReplySubject = escapeHtml(replySubject);
  const safeReplyHtml = escapeHtml(replyMessage).replace(/\r?\n/g, "<br />");
  const safeResponder = escapeHtml(repliedByName || "MaanakSetu Support Desk");

  const text = [
    `Namaste ${plainName},`,
    "",
    "Thank you for contacting MaanakSetu — Digital Legal Metrology Portal.",
    `Here is our official response to your enquiry (${reference}):`,
    "",
    `Subject: ${replySubject}`,
    `Responded By: ${repliedByName || "MaanakSetu Support Desk"}`,
    "",
    replyMessage,
    "",
    "--- Original Enquiry ---",
    `Reference: ${reference}`,
    `Topic: ${originalSubject || "General Enquiry"}`,
    originalMessage || "",
    "",
    "Regards,",
    "MaanakSetu Support Desk",
    "Department of Consumer Affairs (Legal Metrology Portal)",
  ].join("\n");

  const html = buildBrandedEmailHtml({
    title: "Official Response to Your Enquiry",
    subtitle: `Reference ${reference || "Support"} • MaanakSetu Portal`,
    hasLogo,
    footerNote:
      "This is an official response from the MaanakSetu Support Desk. You may reply directly to this email if you need further assistance.",
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 16px; color: #334155;">
        Thank you for reaching out to the <strong>MaanakSetu Legal Metrology Support Desk</strong>. Our administration team has reviewed your enquiry and sent the official response below:
      </p>

      <table role="presentation" class="email-kv-table" width="100%" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; margin: 0 0 16px; font-size: 13px;">
        <tr>
          <td class="email-kv-label" style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: 700; color: #1f2a6b; width: 34%;">Enquiry Reference</td>
          <td class="email-kv-val email-break" style="padding: 8px 12px; border: 1px solid #e2e8f0; font-family: monospace; font-weight: 700; color: #0f172a; word-break: break-word;">${safeRef}</td>
        </tr>
        <tr>
          <td class="email-kv-label" style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: 700; color: #1f2a6b;">Subject</td>
          <td class="email-kv-val email-break" style="padding: 8px 12px; border: 1px solid #e2e8f0; font-weight: 600; color: #0f172a; word-break: break-word;">${safeReplySubject}</td>
        </tr>
        <tr>
          <td class="email-kv-label" style="padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-weight: 700; color: #1f2a6b;">Responded By</td>
          <td class="email-kv-val email-break" style="padding: 8px 12px; border: 1px solid #e2e8f0; color: #334155; word-break: break-word;">${safeResponder}</td>
        </tr>
      </table>

      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #1f2a6b;">
        Official Response
      </p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #f28c28; border-radius: 10px; padding: 14px 16px; color: #0f172a; font-size: 14px; line-height: 1.65; margin: 0 0 18px;">
        ${safeReplyHtml}
      </div>

      <div style="background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 10px; padding: 12px 14px;">
        <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b;">
          Your Original Enquiry (${safeOrigSubject})
        </p>
        <p style="margin: 0; font-size: 12.5px; color: #475569; line-height: 1.55;">
          ${safeOrigMessageHtml}
        </p>
      </div>

      <p style="margin: 18px 0 0; font-size: 13px; color: #334155;">
        Warm regards,<br />
        <strong>MaanakSetu Support Desk</strong><br />
        <span style="color: #64748b; font-size: 12px;">Department of Consumer Affairs — Digital Legal Metrology Portal</span>
      </p>
    `,
  });

  return sendMailWithFallback({
    to,
    replyTo: config.contactReceiver || config.from || undefined,
    subject: replySubject,
    text,
    html,
    devTag: `Contact Reply (${reference || "Inbox"})`,
  });
}

async function sendInquiryPairEmails({
  fullName,
  email,
  mobile,
  topicLabel,
  topicValue,
  message,
  reference,
  extraFields = [],
  userMailSubject,
  userTitle,
  userSubtitle,
  userGreetingLead,
  userSummaryHeading,
  userFooterNote,
  userClosingNote,
  adminMailSubject,
  adminTitle,
  adminSubtitle,
  adminIntro,
  devTagPrefix,
}) {
  const config = getSmtpConfig();
  const hasLogo = fs.existsSync(LOCKUP_LOGO_PATH);
  const safeName = escapeHtml(fullName);
  const safeEmail = escapeHtml(email);
  const safeMobile = escapeHtml(mobile || "Not provided");
  const safeTopic = escapeHtml(topicValue);
  const safeReference = escapeHtml(reference);
  const safeMessageHtml = escapeHtml(message).replace(/\n/g, "<br />");

  const extraTextLines = extraFields.map((f) => `${f.label}: ${f.value}`);
  const extraUserHtmlLines = extraFields
    .map(
      (f) =>
        `<p style="margin: 0 0 4px;"><strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(f.value)}</p>`,
    )
    .join("");
  const extraAdminRows = extraFields
    .map(
      (f) => `
        <tr>
          <td class="email-kv-label" style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">${escapeHtml(f.label)}</td>
          <td class="email-kv-val email-break" style="border-bottom: 1px solid #e2e8f0; word-break: break-word;">${escapeHtml(f.value)}</td>
        </tr>`,
    )
    .join("");

  const userMailText = [
    `Namaste ${fullName},`,
    "",
    "Warm greetings from MaanakSetu – Trust in Every Measurement!",
    userGreetingLead,
    "",
    `Reference ID: ${reference}`,
    `${topicLabel}: ${topicValue}`,
    ...extraTextLines,
    `Your Message: ${message}`,
    "",
    "Warm regards,",
    "MaanakSetu Support Desk",
    "Department of Consumer Affairs, Legal Metrology Portal",
  ].join("\n");

  const userMailHtml = buildBrandedEmailHtml({
    title: userTitle,
    subtitle: userSubtitle,
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 12px;">Namaste <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 14px;">
        Warm greetings from <strong>MaanakSetu – Trust in Every Measurement</strong>! ${escapeHtml(userGreetingLead)}
      </p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #f58220; border-radius: 10px; padding: 14px 16px; margin: 0 0 16px;">
        <p style="margin: 0 0 6px; font-size: 12px; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">${escapeHtml(userSummaryHeading)}</p>
        <p style="margin: 0 0 4px;"><strong>Reference ID:</strong> <span style="font-family: monospace; color: #001c5c;">${safeReference}</span></p>
        <p style="margin: 0 0 8px;"><strong>${escapeHtml(topicLabel)}:</strong> ${safeTopic}</p>
        ${extraUserHtmlLines}
        <p style="margin: 0 0 4px;"><strong>Your Message:</strong></p>
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; color: #1e293b;">${safeMessageHtml}</div>
      </div>
      <p style="margin: 0; font-size: 13px; color: #475569;">
        ${userClosingNote}
      </p>
    `,
    footerNote: userFooterNote,
  });

  const adminRecipient = config.contactReceiver || "smtp-user@local.dev";
  const adminMailText = [
    adminIntro,
    "",
    `Reference ID: ${reference}`,
    `Full Name: ${fullName}`,
    `Email Address: ${email}`,
    `Mobile Number: ${mobile || "Not provided"}`,
    `${topicLabel}: ${topicValue}`,
    ...extraTextLines,
    "",
    "Message:",
    message,
  ].join("\n");

  const adminMailHtml = buildBrandedEmailHtml({
    title: adminTitle,
    subtitle: adminSubtitle,
    hasLogo,
    bodyHtml: `
      <p style="margin: 0 0 14px;">${escapeHtml(adminIntro)}</p>
      <table role="presentation" class="email-kv-table" width="100%" cellspacing="0" cellpadding="8" style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; margin: 0 0 16px; font-size: 13px;">
        <tr style="background: #f8fafc;">
          <td class="email-kv-label" style="border-bottom: 1px solid #e2e8f0; font-weight: 700; width: 36%; color: #001c5c;">Reference ID</td>
          <td class="email-kv-val email-break" style="border-bottom: 1px solid #e2e8f0; font-family: monospace; word-break: break-word;">${safeReference}</td>
        </tr>
        <tr>
          <td class="email-kv-label" style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">Full Name</td>
          <td class="email-kv-val email-break" style="border-bottom: 1px solid #e2e8f0; word-break: break-word;">${safeName}</td>
        </tr>
        <tr style="background: #f8fafc;">
          <td class="email-kv-label" style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">User Email</td>
          <td class="email-kv-val email-break" style="border-bottom: 1px solid #e2e8f0; word-break: break-all;"><a href="mailto:${safeEmail}" style="color: #0b57d0;">${safeEmail}</a></td>
        </tr>
        <tr>
          <td class="email-kv-label" style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">Mobile Number</td>
          <td class="email-kv-val email-break" style="border-bottom: 1px solid #e2e8f0; word-break: break-word;">${safeMobile}</td>
        </tr>
        ${extraAdminRows}
        <tr style="background: #f8fafc;">
          <td class="email-kv-label" style="font-weight: 700; color: #001c5c;">${escapeHtml(topicLabel)}</td>
          <td class="email-kv-val email-break" style="word-break: break-word;">${safeTopic}</td>
        </tr>
      </table>
      <p style="margin: 0 0 6px; font-weight: 700; color: #001c5c;">Message:</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #001c5c; border-radius: 8px; padding: 12px 14px; color: #0f172a;">
        ${safeMessageHtml}
      </div>
      <p style="margin: 14px 0 0; font-size: 12px; color: #64748b;">
        Replying to this email will automatically address <strong>${safeName} (${safeEmail})</strong>.
      </p>
    `,
  });

  const [userResult, adminResult] = await Promise.all([
    sendMailWithFallback({
      to: email,
      subject: userMailSubject,
      text: userMailText,
      html: userMailHtml,
      devTag: `${devTagPrefix} Greeting -> User`,
    }),
    adminRecipient
      ? sendMailWithFallback({
          to: adminRecipient,
          replyTo: email,
          subject: adminMailSubject,
          text: adminMailText,
          html: adminMailHtml,
          devTag: `${devTagPrefix} Message -> SMTP_USER`,
        })
      : Promise.resolve({ mode: config.configured ? "smtp" : "dev-fallback", sent: false }),
  ]);

  return {
    mode: userResult.mode,
    userEmailSent: Boolean(userResult.sent),
    adminEmailSent: Boolean(adminResult.sent),
    hasLogoAttachment: hasLogo,
  };
}

async function sendContactEmails({ fullName, email, mobile, subject, message, reference }) {
  const safeReference = escapeHtml(reference);
  return sendInquiryPairEmails({
    fullName,
    email,
    mobile,
    topicLabel: "Subject",
    topicValue: subject,
    message,
    reference,
    userMailSubject: `Thank you for contacting MaanakSetu (Ref: ${reference})`,
    userTitle: "Thank You for Contacting MaanakSetu",
    userSubtitle: "Greetings & Enquiry Confirmation",
    userGreetingLead:
      "Thank you for contacting us. We have received your message and our Legal Metrology support team will review your request and get back to you shortly.",
    userSummaryHeading: "Enquiry Summary",
    userFooterNote:
      "Thank you for connecting with MaanakSetu | Department of Consumer Affairs (Legal Metrology Support Portal)",
    userClosingNote: `Please keep your reference ID <strong>${safeReference}</strong> handy for future follow-ups. Wishing you a great day!`,
    adminMailSubject: `[MaanakSetu Contact] ${subject} (${reference})`,
    adminTitle: "New Contact Enquiry Received",
    adminSubtitle: `Portal Support Inbox • Ref ${reference}`,
    adminIntro: "A user has submitted a new enquiry through the MaanakSetu Contact Us page:",
    devTagPrefix: "Contact",
  });
}

async function sendGrievanceEmails({
  fullName,
  email,
  mobile,
  certificateId,
  category,
  message,
  reference,
}) {
  const safeReference = escapeHtml(reference);
  return sendInquiryPairEmails({
    fullName,
    email,
    mobile,
    topicLabel: "Category",
    topicValue: category,
    message,
    reference,
    extraFields: certificateId ? [{ label: "Certificate / Instrument ID", value: certificateId }] : [],
    userMailSubject: `MaanakSetu Grievance Recorded (Ref: ${reference})`,
    userTitle: "Grievance Recorded Successfully",
    userSubtitle: "Grievance Redressal Confirmation",
    userGreetingLead:
      "Your grievance has been recorded in our system. Our Legal Metrology grievance redressal team will review your complaint according to our escalation SLA.",
    userSummaryHeading: "Grievance Summary",
    userFooterNote:
      "MaanakSetu Grievance Redressal Desk | Department of Consumer Affairs (Legal Metrology Portal)",
    userClosingNote: `Keep your reference ID <strong>${safeReference}</strong> handy to track resolution updates.`,
    adminMailSubject: `[MaanakSetu Grievance] ${category} (${reference})`,
    adminTitle: "New Grievance Submitted",
    adminSubtitle: `Grievance Redressal Queue • Ref ${reference}`,
    adminIntro: "A user has lodged a new grievance through the MaanakSetu Grievance Redressal page:",
    devTagPrefix: "Grievance",
  });
}

async function warmMailer() {
  const config = getSmtpConfig();
  if (!config.configured) return false;
  try {
    await getTransporter(config).verify();
    return true;
  } catch (err) {
    console.error("[MaanakSetu Mailer] Warmup failed:", err?.message || err);
    return false;
  }
}

module.exports = {
  buildBrandedEmailHtml,
  sendRegistrationOtpEmail,
  sendPasswordResetOtpEmail,
  sendGrievanceOtpEmail,
  sendPasswordChangedEmail,
  sendTemporaryPasswordEmail,
  sendContactEmails,
  sendContactReplyEmail,
  sendGrievanceEmails,
  sendGrievanceStatusEmail,
  getSmtpConfig,
  warmMailer,
};
