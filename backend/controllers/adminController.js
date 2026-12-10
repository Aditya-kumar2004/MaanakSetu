const {
  createStaffUserSchema,
  createBusinessAdminSchema,
  updateUserStatusSchema,
  testCentreSchema,
  updateTestCentreSchema,
  updateGrievanceStatusSchema,
  noticeSchema,
  updateNoticeSchema,
  replyContactMessageSchema,
} = require("../validators/adminValidator");
const { parseSupportQuery } = require("../utils/supportRecords");
const { extractRequestIp } = require("../utils/audit");
const {
  sendTemporaryPasswordEmail,
  sendGrievanceStatusEmail,
  sendContactReplyEmail,
} = require("../utils/mailer");
const { ensureAdminTables } = require("../utils/adminTables");
const usersService = require("../services/adminUsersService");
const opsService = require("../services/adminOperationsService");

function actorFromReq(req) {
  return {
    actorUserId: req.user?.userId || null,
    actorRole: req.user?.role || "ADMIN",
    ipAddress: extractRequestIp(req),
  };
}

function handleControllerError(res, err, fallbackMessage) {
  const status = err?.statusCode || 500;
  if (status >= 500) {
    console.error("[Admin API Error]", err);
  }
  return res.status(status).json({
    success: false,
    message: status < 500 && err?.message ? err.message : fallbackMessage,
  });
}

function zodErrorMessage(parsed) {
  return parsed.error?.issues?.[0]?.message || "Invalid request payload.";
}

async function overview(req, res) {
  try {
    await ensureAdminTables();
    const data = await usersService.getOverview();
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load admin overview metrics.");
  }
}

async function getUsers(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await usersService.listUsers({
      page: q.page,
      limit: q.limit,
      search: q.search,
      role: req.query.role,
      status: req.query.status,
      district: req.query.district,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load users.");
  }
}

async function getUserById(req, res) {
  try {
    await ensureAdminTables();
    const user = await usersService.getUserDetail(req.params.id);
    return res.json({ success: true, user });
  } catch (err) {
    return handleControllerError(res, err, "Could not load user details.");
  }
}

async function createUser(req, res) {
  const parsed = createStaffUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }

  try {
    await ensureAdminTables();
    const { user, tempPassword } = await usersService.createStaffUser(
      parsed.data,
      actorFromReq(req),
    );

    setImmediate(() => {
      sendTemporaryPasswordEmail({
        to: user.email,
        recipientName: user.fullName,
        role: user.role,
        tempPassword,
        isReset: false,
      }).catch((mailErr) => {
        console.error("[Admin Mailer] Temporary password email failed:", mailErr?.message || mailErr);
      });
    });

    return res.status(201).json({
      success: true,
      message: `${user.role} account created and temporary credentials emailed to ${user.email}.`,
      user,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not create staff account.");
  }
}

async function patchUserStatus(req, res) {
  const parsed = updateUserStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }

  try {
    await ensureAdminTables();
    const user = await usersService.updateUserStatus(
      req.params.id,
      parsed.data,
      actorFromReq(req),
    );
    return res.json({
      success: true,
      message: `Account status updated to ${user.accountStatus}.`,
      user,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not update account status.");
  }
}

async function resetUserPassword(req, res) {
  try {
    await ensureAdminTables();
    const { user, tempPassword } = await usersService.resetUserTemporaryPassword(
      req.params.id,
      actorFromReq(req),
    );

    setImmediate(() => {
      sendTemporaryPasswordEmail({
        to: user.email,
        recipientName: user.fullName,
        role: user.role,
        tempPassword,
        isReset: true,
      }).catch((mailErr) => {
        console.error("[Admin Mailer] Password reset email failed:", mailErr?.message || mailErr);
      });
    });

    return res.json({
      success: true,
      message: `A new temporary password has been emailed to ${user.email}.`,
      user: { id: user.id, email: user.email, mustChangePassword: true },
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not reset temporary password.");
  }
}

async function getBusinesses(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await usersService.listBusinesses({
      page: q.page,
      limit: q.limit,
      search: q.search,
      state: req.query.state,
      district: req.query.district,
      status: req.query.status,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load businesses.");
  }
}

async function createBusiness(req, res) {
  const parsed = createBusinessAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }

  try {
    await ensureAdminTables();
    const { business, tempPassword } = await usersService.createBusinessAccount(
      parsed.data,
      actorFromReq(req),
    );

    setImmediate(() => {
      sendTemporaryPasswordEmail({
        to: business.ownerEmail,
        recipientName: business.ownerName,
        role: "BUSINESS",
        tempPassword,
        isReset: false,
      }).catch((mailErr) => {
        console.error("[Admin Mailer] Business welcome email failed:", mailErr?.message || mailErr);
      });
    });

    return res.status(201).json({
      success: true,
      message: `Business "${business.businessName}" registered and credentials emailed to ${business.ownerEmail}.`,
      business,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not register business account.");
  }
}

async function getBusinessById(req, res) {
  try {
    await ensureAdminTables();
    const business = await usersService.getBusinessDetail(req.params.id);
    return res.json({ success: true, business });
  } catch (err) {
    return handleControllerError(res, err, "Could not load business details.");
  }
}

async function getTestCentres(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await opsService.listTestCentres({
      page: q.page,
      limit: q.limit,
      search: q.search,
      status: req.query.status,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load test centres.");
  }
}

async function postTestCentre(req, res) {
  const parsed = testCentreSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }
  try {
    await ensureAdminTables();
    const testCentre = await opsService.createTestCentre(parsed.data, actorFromReq(req));
    return res.status(201).json({
      success: true,
      message: "Test centre created successfully.",
      testCentre,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not create test centre.");
  }
}

async function patchTestCentre(req, res) {
  const parsed = updateTestCentreSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }
  try {
    await ensureAdminTables();
    const testCentre = await opsService.updateTestCentre(
      req.params.id,
      parsed.data,
      actorFromReq(req),
    );
    return res.json({
      success: true,
      message: "Test centre updated successfully.",
      testCentre,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not update test centre.");
  }
}

async function getGrievanceById(req, res) {
  try {
    await ensureAdminTables();
    const detail = await opsService.getGrievanceDetail(req.params.id);
    return res.json({ success: true, ...detail });
  } catch (err) {
    return handleControllerError(res, err, "Could not load grievance details.");
  }
}

async function patchGrievanceStatus(req, res) {
  const parsed = updateGrievanceStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }

  try {
    await ensureAdminTables();
    const result = await opsService.updateGrievanceStatus(
      req.params.id,
      parsed.data,
      actorFromReq(req),
    );

    const g = result.grievance;
    setImmediate(() => {
      sendGrievanceStatusEmail({
        to: g.email,
        recipientName: g.full_name,
        reference: g.reference_code || `#${g.id}`,
        oldStatus: result.oldStatus,
        newStatus: g.status,
        remarks: parsed.data.remarks,
      }).catch((mailErr) => {
        console.error("[Admin Mailer] Grievance status email failed:", mailErr?.message || mailErr);
      });
    });

    return res.json({
      success: true,
      message: `Grievance status updated to ${g.status}.`,
      grievance: g,
      updateRecord: result.updateRecord,
      allowedNextStatuses: result.allowedNextStatuses,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not update grievance status.");
  }
}

async function getContactMessageById(req, res) {
  try {
    await ensureAdminTables();
    const detail = await opsService.getContactMessageDetail(req.params.id);
    return res.json({
      success: true,
      contactMessage: detail.contactMessage,
      replies: detail.replies,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not load contact message details.");
  }
}

async function postContactReply(req, res) {
  const parsed = replyContactMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }

  try {
    await ensureAdminTables();
    const result = await opsService.replyToContactMessage(
      req.params.id,
      parsed.data,
      actorFromReq(req),
    );

    let emailSent = false;
    let deliveryMode = "dev-fallback";

    try {
      const mailResult = await sendContactReplyEmail({
        to: result.contact.email,
        recipientName: result.contact.full_name,
        reference: result.contact.reference_code || `#${result.contact.id}`,
        originalSubject: result.contact.subject,
        originalMessage: result.contact.message,
        replySubject: result.replySubject,
        replyMessage: parsed.data.message,
        repliedByName: result.actorName,
      });
      emailSent = Boolean(mailResult?.sent);
      deliveryMode = mailResult?.mode || deliveryMode;
      if (emailSent) {
        await opsService.markContactReplyEmailSent(result.reply.id, true);
      }
    } catch (mailErr) {
      console.error("[Admin Mailer] Contact reply email failed:", mailErr?.message || mailErr);
      deliveryMode = "smtp-error";
    }

    const replyRecord = {
      ...result.reply,
      email_sent: emailSent,
    };

    return res.status(201).json({
      success: true,
      emailSent,
      deliveryMode,
      message: emailSent
        ? `Reply recorded and emailed to ${result.contact.email}.`
        : "Reply saved to inbox history. Email dispatch is inactive or unavailable in this environment.",
      reply: replyRecord,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not send reply to this contact enquiry.");
  }
}

async function getReportsSummary(req, res) {
  try {
    await ensureAdminTables();
    const summary = await opsService.getReportsSummary();
    return res.json({ success: true, ...summary });
  } catch (err) {
    return handleControllerError(res, err, "Could not load reports summary.");
  }
}

async function exportReport(req, res) {
  try {
    await ensureAdminTables();
    const type = String(req.params.type || "").toLowerCase();
    const { csv } = await opsService.exportReportCsv(type, actorFromReq(req));
    const dateStamp = new Date().toISOString().slice(0, 10);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="maanaksetu-${type}-${dateStamp}.csv"`,
    );
    return res.status(200).send(csv);
  } catch (err) {
    return handleControllerError(res, err, "Could not export report.");
  }
}

async function getAuditLogs(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await opsService.listAuditLogs({
      page: q.page,
      limit: q.limit,
      search: q.search,
      actor: req.query.actor,
      action: req.query.action,
      entityType: req.query.entityType,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load audit logs.");
  }
}

async function getAdminNotices(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await opsService.listNotices({
      page: q.page,
      limit: q.limit,
      search: q.search,
      category: req.query.category,
      year: req.query.year,
      publishedOnly: false,
      publishedFilter: req.query.published,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return handleControllerError(res, err, "Could not load notices.");
  }
}

async function postNotice(req, res) {
  const parsed = noticeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }
  try {
    await ensureAdminTables();
    const notice = await opsService.createNotice(parsed.data, actorFromReq(req));
    return res.status(201).json({
      success: true,
      message: notice.isPublished ? "Notice published." : "Notice saved as draft.",
      notice,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not create notice.");
  }
}

async function patchNotice(req, res) {
  const parsed = updateNoticeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: zodErrorMessage(parsed) });
  }
  try {
    await ensureAdminTables();
    const notice = await opsService.updateNotice(
      req.params.id,
      parsed.data,
      actorFromReq(req),
    );
    return res.json({
      success: true,
      message: "Notice updated successfully.",
      notice,
    });
  } catch (err) {
    return handleControllerError(res, err, "Could not update notice.");
  }
}

async function removeNotice(req, res) {
  try {
    await ensureAdminTables();
    await opsService.deleteNotice(req.params.id, actorFromReq(req));
    return res.json({ success: true, message: "Notice deleted." });
  } catch (err) {
    return handleControllerError(res, err, "Could not delete notice.");
  }
}

module.exports = {
  overview,
  getUsers,
  getUserById,
  createUser,
  patchUserStatus,
  resetUserPassword,
  getBusinesses,
  createBusiness,
  getBusinessById,
  getTestCentres,
  postTestCentre,
  patchTestCentre,
  getGrievanceById,
  patchGrievanceStatus,
  getContactMessageById,
  postContactReply,
  getReportsSummary,
  exportReport,
  getAuditLogs,
  getAdminNotices,
  postNotice,
  patchNotice,
  removeNotice,
};
