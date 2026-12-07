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
      <div style="background: #ffffff; padding: 16px 24px; text-align: center; border-bottom: 1px solid #e2e8f0;">
        <img
          src="cid:${HEADER_LOGO_CID}"
          alt="Ministry of Consumer Affairs, Food and Public Distribution | MaanakSetu - Trust in Every Measurement"
          style="width: 100%; max-width: 410px; height: auto; display: block; margin: 0 auto;"
        />
      </div>
    `
    : "";

  return `
    <div style="background: #f1f5f9; padding: 20px 12px; font-family: Arial, sans-serif;">
      <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 14px; overflow: hidden;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse;">
          <tr>
            <td width="34%" height="4" style="background: #f58220; font-size: 0; line-height: 0;">&nbsp;</td>
            <td width="32%" height="4" style="background: #ffffff; font-size: 0; line-height: 0;">&nbsp;</td>
            <td width="34%" height="4" style="background: #138a3d; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>
        </table>
        ${logoSection}
        <div style="background: #001c5c; color: #ffffff; padding: 18px 24px;">
          <h2 style="margin: 0; font-size: 18px; line-height: 1.3;">${escapeHtml(title)}</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #cbd5e1;">${escapeHtml(subtitle)}</p>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #0f172a; font-size: 14px; line-height: 1.6;">
          ${bodyHtml}
        </div>
        <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 24px; font-size: 12px; color: #475569; line-height: 1.5;">
          ${escapeHtml(footerNote || "MaanakSetu – Trust in Every Measurement | Department of Consumer Affairs (Legal Metrology Prototype)")}
        </div>
      </div>
    </div>
  `;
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
        <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #001c5c;">${escapeHtml(otp)}</span>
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
          <td style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">${escapeHtml(f.label)}</td>
          <td style="border-bottom: 1px solid #e2e8f0;">${escapeHtml(f.value)}</td>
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
      <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse: collapse; border: 1px solid #e2e8f0; margin: 0 0 16px; font-size: 13px;">
        <tr style="background: #f8fafc;">
          <td style="border-bottom: 1px solid #e2e8f0; font-weight: 700; width: 150px; color: #001c5c;">Reference ID</td>
          <td style="border-bottom: 1px solid #e2e8f0; font-family: monospace;">${safeReference}</td>
        </tr>
        <tr>
          <td style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">Full Name</td>
          <td style="border-bottom: 1px solid #e2e8f0;">${safeName}</td>
        </tr>
        <tr style="background: #f8fafc;">
          <td style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">User Email</td>
          <td style="border-bottom: 1px solid #e2e8f0;"><a href="mailto:${safeEmail}" style="color: #0b57d0;">${safeEmail}</a></td>
        </tr>
        <tr>
          <td style="border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #001c5c;">Mobile Number</td>
          <td style="border-bottom: 1px solid #e2e8f0;">${safeMobile}</td>
        </tr>
        ${extraAdminRows}
        <tr style="background: #f8fafc;">
          <td style="font-weight: 700; color: #001c5c;">${escapeHtml(topicLabel)}</td>
          <td>${safeTopic}</td>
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
  sendRegistrationOtpEmail,
  sendPasswordResetOtpEmail,
  sendGrievanceOtpEmail,
  sendPasswordChangedEmail,
  sendContactEmails,
  sendGrievanceEmails,
  getSmtpConfig,
  warmMailer,
};
