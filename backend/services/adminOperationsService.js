const { pool } = require("../config/db");
const { writeAudit } = require("../utils/audit");
const { buildPagination, escapeLikePattern } = require("../utils/supportRecords");
const { createHttpError, parsePositiveId } = require("./adminUsersService");

const ALLOWED_GRIEVANCE_TRANSITIONS = {
  OPEN: ["IN_REVIEW"],
  IN_REVIEW: ["RESOLVED"],
  RESOLVED: ["CLOSED", "IN_REVIEW"],
  CLOSED: [],
};

function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return "";
  let str = value instanceof Date ? value.toISOString() : String(value);
  // Prevent CSV formula injection when opened in Excel / Calc
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers, rows) {
  const headerLine = headers.map((h) => sanitizeCsvCell(h.label)).join(",");
  const dataLines = rows.map((row) => headers.map((h) => sanitizeCsvCell(row[h.key])).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

async function listTestCentres({ page, limit, search, status }) {
  const params = [];
  const conditions = [];

  if (status && status !== "ALL") {
    const norm = String(status).trim().toUpperCase();
    if (norm !== "ACTIVE" && norm !== "INACTIVE") {
      throw createHttpError(400, "Invalid test centre status filter.");
    }
    params.push(norm);
    conditions.push(`tc.status = $${params.length}`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(
      COALESCE(tc.name, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(tc.licence_number, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(tc.state, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(tc.district, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(tc.contact_email, '') ILIKE ${p} ESCAPE '\\'
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const [countRes, rowsRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM test_centres tc ${whereClause}`, params),
    pool.query(
      `SELECT
         tc.id,
         tc.name,
         tc.licence_number,
         tc.state,
         tc.district,
         tc.address,
         tc.contact_email,
         tc.contact_mobile,
         tc.status,
         tc.created_at,
         tc.updated_at,
         COUNT(sp.id)::int AS assigned_staff_count
       FROM test_centres tc
       LEFT JOIN staff_profiles sp ON sp.test_centre_id = tc.id
       ${whereClause}
       GROUP BY tc.id
       ORDER BY tc.created_at DESC, tc.id DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  return {
    items: rowsRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      licenceNumber: r.licence_number,
      state: r.state,
      district: r.district,
      address: r.address,
      contactEmail: r.contact_email,
      contactMobile: r.contact_mobile,
      status: r.status,
      assignedStaffCount: r.assigned_staff_count,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    pagination: buildPagination(total, page, limit),
  };
}

async function createTestCentre(data, { actorUserId, actorRole, ipAddress }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const dup = await client.query(
      "SELECT id FROM test_centres WHERE UPPER(licence_number) = UPPER($1) LIMIT 1",
      [data.licenceNumber],
    );
    if (dup.rows.length > 0) {
      throw createHttpError(409, "A test centre with this licence number already exists.");
    }

    const res = await client.query(
      `INSERT INTO test_centres (
         name, licence_number, state, district, address, contact_email, contact_mobile, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.name,
        data.licenceNumber.toUpperCase(),
        data.state,
        data.district,
        data.address,
        data.contactEmail.toLowerCase(),
        data.contactMobile,
        data.status || "ACTIVE",
      ],
    );
    const tc = res.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "CREATE_TEST_CENTRE",
      entityType: "TEST_CENTRE",
      entityId: tc.id,
      metadata: { name: tc.name, licenceNumber: tc.licence_number },
      ipAddress,
    });

    await client.query("COMMIT");
    return {
      id: tc.id,
      name: tc.name,
      licenceNumber: tc.licence_number,
      state: tc.state,
      district: tc.district,
      address: tc.address,
      contactEmail: tc.contact_email,
      contactMobile: tc.contact_mobile,
      status: tc.status,
      createdAt: tc.created_at,
      updatedAt: tc.updated_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function updateTestCentre(rawId, data, { actorUserId, actorRole, ipAddress }) {
  const tcId = parsePositiveId(rawId, "test centre ID");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingRes = await client.query(
      "SELECT * FROM test_centres WHERE id = $1 LIMIT 1 FOR UPDATE",
      [tcId],
    );
    if (existingRes.rows.length === 0) {
      throw createHttpError(404, "Test centre not found.");
    }
    const existing = existingRes.rows[0];

    const nextLicence = data.licenceNumber
      ? data.licenceNumber.toUpperCase()
      : existing.licence_number;
    if (data.licenceNumber && nextLicence !== existing.licence_number) {
      const dup = await client.query(
        "SELECT id FROM test_centres WHERE UPPER(licence_number) = UPPER($1) AND id <> $2 LIMIT 1",
        [nextLicence, tcId],
      );
      if (dup.rows.length > 0) {
        throw createHttpError(409, "Another test centre already uses this licence number.");
      }
    }

    const updatedRes = await client.query(
      `UPDATE test_centres
       SET name = $1,
           licence_number = $2,
           state = $3,
           district = $4,
           address = $5,
           contact_email = $6,
           contact_mobile = $7,
           status = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        data.name ?? existing.name,
        nextLicence,
        data.state ?? existing.state,
        data.district ?? existing.district,
        data.address ?? existing.address,
        data.contactEmail ? data.contactEmail.toLowerCase() : existing.contact_email,
        data.contactMobile ?? existing.contact_mobile,
        data.status ?? existing.status,
        tcId,
      ],
    );
    const tc = updatedRes.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "UPDATE_TEST_CENTRE",
      entityType: "TEST_CENTRE",
      entityId: tc.id,
      metadata: { name: tc.name, licenceNumber: tc.licence_number, status: tc.status },
      ipAddress,
    });

    await client.query("COMMIT");
    return {
      id: tc.id,
      name: tc.name,
      licenceNumber: tc.licence_number,
      state: tc.state,
      district: tc.district,
      address: tc.address,
      contactEmail: tc.contact_email,
      contactMobile: tc.contact_mobile,
      status: tc.status,
      createdAt: tc.created_at,
      updatedAt: tc.updated_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function getGrievanceDetail(rawId) {
  const grievanceId = parsePositiveId(rawId, "grievance ID");
  const [grvRes, updatesRes] = await Promise.all([
    pool.query(
      `SELECT
         g.*,
         u.full_name AS registered_user_name,
         u.role_name AS user_role,
         u.account_status AS user_account_status,
         b.business_name,
         b.district,
         b.state
       FROM grievances g
       LEFT JOIN users u ON u.id = g.user_id
       LEFT JOIN businesses b ON b.user_id = u.id
       WHERE g.id = $1
       LIMIT 1`,
      [grievanceId],
    ),
    pool.query(
      `SELECT
         gu.id,
         gu.old_status,
         gu.new_status,
         gu.remarks,
         gu.updated_by,
         gu.created_at,
         u.full_name AS updated_by_name,
         u.role_name AS updated_by_role
       FROM grievance_updates gu
       LEFT JOIN users u ON u.id = gu.updated_by
       WHERE gu.grievance_id = $1
       ORDER BY gu.created_at DESC, gu.id DESC`,
      [grievanceId],
    ),
  ]);

  if (grvRes.rows.length === 0) {
    throw createHttpError(404, "Grievance not found.");
  }

  const g = grvRes.rows[0];
  return {
    grievance: g,
    history: updatesRes.rows.map((h) => ({
      id: h.id,
      oldStatus: h.old_status,
      newStatus: h.new_status,
      remarks: h.remarks,
      updatedBy: h.updated_by,
      updatedByName: h.updated_by_name || null,
      updatedByRole: h.updated_by_role || null,
      createdAt: h.created_at,
    })),
    allowedNextStatuses: ALLOWED_GRIEVANCE_TRANSITIONS[g.status] || [],
  };
}

async function updateGrievanceStatus(
  rawId,
  { status: newStatus, remarks },
  { actorUserId, actorRole, ipAddress },
) {
  const grievanceId = parsePositiveId(rawId, "grievance ID");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const curRes = await client.query(
      "SELECT * FROM grievances WHERE id = $1 LIMIT 1 FOR UPDATE",
      [grievanceId],
    );
    if (curRes.rows.length === 0) {
      throw createHttpError(404, "Grievance not found.");
    }
    const current = curRes.rows[0];
    const allowed = ALLOWED_GRIEVANCE_TRANSITIONS[current.status] || [];

    if (!allowed.includes(newStatus)) {
      throw createHttpError(
        400,
        `Status transition from ${current.status} to ${newStatus} is not allowed.`,
      );
    }

    const updatedRes = await client.query(
      `UPDATE grievances
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [newStatus, grievanceId],
    );
    const updated = updatedRes.rows[0];

    const historyRes = await client.query(
      `INSERT INTO grievance_updates (grievance_id, old_status, new_status, remarks, updated_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, old_status, new_status, remarks, created_at`,
      [grievanceId, current.status, newStatus, remarks, actorUserId],
    );

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "UPDATE_GRIEVANCE_STATUS",
      entityType: "GRIEVANCE",
      entityId: grievanceId,
      metadata: {
        referenceCode: current.reference_code,
        oldStatus: current.status,
        newStatus,
        remarks,
      },
      ipAddress,
    });

    await client.query("COMMIT");

    return {
      grievance: updated,
      oldStatus: current.status,
      updateRecord: historyRes.rows[0],
      allowedNextStatuses: ALLOWED_GRIEVANCE_TRANSITIONS[updated.status] || [],
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function getContactMessageDetail(rawId) {
  const contactId = parsePositiveId(rawId, "contact message ID");
  const [res, repliesRes] = await Promise.all([
    pool.query(
      `SELECT
         c.*,
         u.full_name AS registered_user_name,
         u.role_name AS user_role,
         u.account_status AS user_account_status,
         b.business_name,
         b.business_type,
         b.district,
         b.state
       FROM contact_messages c
       LEFT JOIN users u ON u.id = c.user_id
       LEFT JOIN businesses b ON b.user_id = u.id
       WHERE c.id = $1
       LIMIT 1`,
      [contactId],
    ),
    pool.query(
      `SELECT
         cr.id,
         cr.contact_message_id,
         cr.subject,
         cr.reply_message,
         cr.recipient_email,
         cr.email_sent,
         cr.sent_by,
         cr.created_at,
         u.full_name AS sent_by_name,
         u.role_name AS sent_by_role
       FROM contact_replies cr
       LEFT JOIN users u ON u.id = cr.sent_by
       WHERE cr.contact_message_id = $1
       ORDER BY cr.created_at DESC, cr.id DESC`,
      [contactId],
    ),
  ]);
  if (res.rows.length === 0) {
    throw createHttpError(404, "Contact message not found.");
  }
  return {
    contactMessage: res.rows[0],
    replies: repliesRes.rows,
  };
}

async function replyToContactMessage(rawId, data, { actorUserId, actorRole, ipAddress }) {
  const contactId = parsePositiveId(rawId, "contact message ID");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const contactRes = await client.query(
      `SELECT id, reference_code, full_name, email, subject, message
       FROM contact_messages
       WHERE id = $1
       FOR UPDATE`,
      [contactId],
    );
    if (contactRes.rows.length === 0) {
      throw createHttpError(404, "Contact message not found.");
    }
    const contact = contactRes.rows[0];

    const fallbackRef = contact.reference_code ? ` (${contact.reference_code})` : "";
    const defaultSubject = `Re: ${contact.subject || "MaanakSetu Enquiry"}${fallbackRef}`;
    const replySubject = ((data.subject || "").trim() || defaultSubject).slice(0, 200);

    let actorName = "MaanakSetu Administrator";
    if (actorUserId) {
      const actorRes = await client.query(
        `SELECT u.full_name, u.admin_settings, sp.designation
         FROM users u
         LEFT JOIN staff_profiles sp ON sp.user_id = u.id
         WHERE u.id = $1
         LIMIT 1`,
        [actorUserId],
      );
      const row = actorRes.rows[0];
      if (row?.full_name) {
        const includeDesig = row.admin_settings?.includeDesignationInReplies !== false;
        actorName =
          includeDesig && row.designation
            ? `${row.full_name} (${row.designation})`
            : row.full_name;
      }
    }

    const insertRes = await client.query(
      `INSERT INTO contact_replies (contact_message_id, subject, reply_message, recipient_email, email_sent, sent_by)
       VALUES ($1, $2, $3, $4, FALSE, $5)
       RETURNING id, contact_message_id, subject, reply_message, recipient_email, email_sent, sent_by, created_at`,
      [contactId, replySubject, data.message, contact.email, actorUserId],
    );
    const reply = insertRes.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "REPLY_CONTACT_MESSAGE",
      entityType: "CONTACT_MESSAGE",
      entityId: contactId,
      metadata: {
        referenceCode: contact.reference_code,
        recipientEmail: contact.email,
        subject: replySubject,
        replyId: reply.id,
      },
      ipAddress,
    });

    await client.query("COMMIT");

    return {
      contact,
      replySubject,
      actorName,
      reply: {
        ...reply,
        sent_by_name: actorName,
        sent_by_role: actorRole || "ADMIN",
      },
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function markContactReplyEmailSent(replyId, sent = true) {
  await pool.query("UPDATE contact_replies SET email_sent = $1 WHERE id = $2", [
    Boolean(sent),
    replyId,
  ]);
}

async function getReportsSummary() {
  const [byStateRes, grvRes, monthlyRes, contactsRes] = await Promise.all([
    pool.query(
      `SELECT state, COUNT(*)::int AS count
       FROM businesses
       GROUP BY state
       ORDER BY count DESC, state ASC
       LIMIT 12`,
    ),
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open,
         COUNT(*) FILTER (WHERE status = 'IN_REVIEW')::int AS in_review,
         COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS resolved,
         COUNT(*) FILTER (WHERE status = 'CLOSED')::int AS closed,
         COUNT(*) FILTER (WHERE verification_method = 'EMAIL_OTP')::int AS guest_otp,
         COUNT(*) FILTER (WHERE verification_method = 'ACCOUNT')::int AS account_verified
       FROM grievances`,
    ),
    pool.query(
      `SELECT
         TO_CHAR(m.month_start, 'YYYY-MM') AS month_key,
         TO_CHAR(m.month_start, 'Mon YYYY') AS label,
         COALESCE(COUNT(u.id), 0)::int AS users,
         COALESCE(COUNT(g.id), 0)::int AS grievances
       FROM generate_series(
         date_trunc('month', NOW()) - INTERVAL '5 months',
         date_trunc('month', NOW()),
         INTERVAL '1 month'
       ) AS m(month_start)
       LEFT JOIN users u ON date_trunc('month', u.created_at) = m.month_start
       LEFT JOIN grievances g ON date_trunc('month', g.created_at) = m.month_start
       GROUP BY m.month_start
       ORDER BY m.month_start ASC`,
    ),
    pool.query(
      `SELECT subject, COUNT(*)::int AS count
       FROM contact_messages
       GROUP BY subject
       ORDER BY count DESC, subject ASC
       LIMIT 10`,
    ),
  ]);

  return {
    businessesByState: byStateRes.rows,
    grievanceMetrics: grvRes.rows[0] || {},
    monthlyActivity: monthlyRes.rows,
    contactsBySubject: contactsRes.rows,
  };
}

async function exportReportCsv(type, { actorUserId, actorRole, ipAddress }) {
  let headers;
  let rows;

  if (type === "users") {
    const res = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.mobile,
         u.role_name,
         u.account_status,
         u.email_verified,
         u.must_change_password,
         u.last_login_at,
         u.created_at
       FROM users u
       ORDER BY u.created_at DESC, u.id DESC`,
    );
    headers = [
      { key: "id", label: "ID" },
      { key: "full_name", label: "Full Name" },
      { key: "email", label: "Email" },
      { key: "mobile", label: "Mobile" },
      { key: "role_name", label: "Role" },
      { key: "account_status", label: "Account Status" },
      { key: "email_verified", label: "Email Verified" },
      { key: "must_change_password", label: "Must Change Password" },
      { key: "last_login_at", label: "Last Login" },
      { key: "created_at", label: "Created At" },
    ];
    rows = res.rows;
  } else if (type === "grievances") {
    const res = await pool.query(
      `SELECT
         id,
         reference_code,
         full_name,
         email,
         mobile,
         certificate_id,
         category,
         status,
         verification_method,
         message,
         created_at,
         updated_at
       FROM grievances
       ORDER BY created_at DESC, id DESC`,
    );
    headers = [
      { key: "id", label: "ID" },
      { key: "reference_code", label: "Reference Code" },
      { key: "full_name", label: "Complainant Name" },
      { key: "email", label: "Email" },
      { key: "mobile", label: "Mobile" },
      { key: "certificate_id", label: "Certificate ID" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
      { key: "verification_method", label: "Verification Method" },
      { key: "message", label: "Message" },
      { key: "created_at", label: "Submitted At" },
      { key: "updated_at", label: "Updated At" },
    ];
    rows = res.rows;
  } else if (type === "businesses") {
    const res = await pool.query(
      `SELECT
         b.id,
         b.business_name,
         b.business_type,
         b.registration_number,
         b.state,
         b.district,
         b.pincode,
         u.full_name AS owner_name,
         u.email AS owner_email,
         u.mobile AS owner_mobile,
         u.account_status AS owner_status,
         b.created_at
       FROM businesses b
       INNER JOIN users u ON u.id = b.user_id
       ORDER BY b.created_at DESC, b.id DESC`,
    );
    headers = [
      { key: "id", label: "ID" },
      { key: "business_name", label: "Business Name" },
      { key: "business_type", label: "Business Type" },
      { key: "registration_number", label: "GST / Licence Number" },
      { key: "state", label: "State" },
      { key: "district", label: "District" },
      { key: "pincode", label: "PIN Code" },
      { key: "owner_name", label: "Owner Name" },
      { key: "owner_email", label: "Owner Email" },
      { key: "owner_mobile", label: "Owner Mobile" },
      { key: "owner_status", label: "Owner Status" },
      { key: "created_at", label: "Registered At" },
    ];
    rows = res.rows;
  } else {
    throw createHttpError(400, "Export type must be users, grievances, or businesses.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "EXPORT_REPORT",
      entityType: "REPORT",
      entityId: type,
      metadata: { format: "CSV", rowCount: rows.length },
      ipAddress,
    });
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return {
    csv: toCsv(headers, rows),
    rowCount: rows.length,
  };
}

async function listAuditLogs({
  page,
  limit,
  search,
  actor,
  action,
  entityType,
  dateFrom,
  dateTo,
}) {
  const params = [];
  const conditions = [];

  if (actor) {
    const trimmed = String(actor).trim();
    if (/^\d+$/.test(trimmed)) {
      params.push(Number(trimmed));
      conditions.push(`a.actor_user_id = $${params.length}`);
    } else {
      params.push(`%${escapeLikePattern(trimmed)}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(COALESCE(u.full_name, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(u.email, '') ILIKE ${p} ESCAPE '\\')`,
      );
    }
  }

  if (action && action !== "ALL") {
    params.push(String(action).trim().toUpperCase());
    conditions.push(`a.action = $${params.length}`);
  }

  if (entityType && entityType !== "ALL") {
    params.push(String(entityType).trim().toUpperCase());
    conditions.push(`a.entity_type = $${params.length}`);
  }

  if (dateFrom) {
    const d = new Date(dateFrom);
    if (Number.isNaN(d.getTime())) {
      throw createHttpError(400, "Invalid dateFrom filter.");
    }
    params.push(d.toISOString());
    conditions.push(`a.created_at >= $${params.length}`);
  }

  if (dateTo) {
    const d = new Date(dateTo);
    if (Number.isNaN(d.getTime())) {
      throw createHttpError(400, "Invalid dateTo filter.");
    }
    params.push(d.toISOString());
    conditions.push(`a.created_at <= $${params.length}`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(
      COALESCE(a.action, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(a.entity_type, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(a.entity_id, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(a.metadata::text, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.full_name, '') ILIKE ${p} ESCAPE '\\'
      OR COALESCE(u.email, '') ILIKE ${p} ESCAPE '\\'
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const [countRes, rowsRes] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_user_id
       ${whereClause}`,
      params,
    ),
    pool.query(
      `SELECT
         a.id,
         a.actor_user_id,
         a.actor_role,
         u.full_name AS actor_name,
         u.email AS actor_email,
         a.action,
         a.entity_type,
         a.entity_id,
         a.metadata,
         a.ip_address,
         a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_user_id
       ${whereClause}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  return {
    items: rowsRes.rows.map((r) => ({
      id: r.id,
      actorUserId: r.actor_user_id,
      actorRole: r.actor_role,
      actorName: r.actor_name || null,
      actorEmail: r.actor_email || null,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      metadata: r.metadata,
      ipAddress: r.ip_address,
      createdAt: r.created_at,
    })),
    pagination: buildPagination(total, page, limit),
  };
}

async function listNotices({
  page,
  limit,
  search,
  category,
  year,
  publishedOnly = false,
  publishedFilter,
}) {
  const params = [];
  const conditions = [];

  if (publishedOnly) {
    conditions.push("n.is_published = TRUE");
  } else if (publishedFilter === "true" || publishedFilter === "false") {
    params.push(publishedFilter === "true");
    conditions.push(`n.is_published = $${params.length}`);
  }

  if (category && category !== "ALL" && category !== "All Notices") {
    params.push(category.trim());
    conditions.push(`n.category = $${params.length}`);
  }

  if (year && /^\d{4}$/.test(String(year).trim())) {
    params.push(Number(year));
    conditions.push(`EXTRACT(YEAR FROM COALESCE(n.published_at, n.created_at)) = $${params.length}`);
  }

  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(
      `(COALESCE(n.title, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(n.body, '') ILIKE ${p} ESCAPE '\\')`,
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const [countRes, rowsRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM notices n ${whereClause}`, params),
    pool.query(
      `SELECT
         n.id,
         n.title,
         n.body,
         n.category,
         n.is_published,
         n.published_at,
         n.created_by,
         n.created_at,
         n.updated_at,
         u.full_name AS author_name
       FROM notices n
       LEFT JOIN users u ON u.id = n.created_by
       ${whereClause}
       ORDER BY COALESCE(n.published_at, n.created_at) DESC, n.id DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset],
    ),
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  return {
    items: rowsRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      category: r.category,
      isPublished: r.is_published,
      publishedAt: r.published_at,
      createdBy: r.created_by,
      authorName: r.author_name || null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
    pagination: buildPagination(total, page, limit),
  };
}

async function createNotice(data, { actorUserId, actorRole, ipAddress }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query(
      `INSERT INTO notices (title, body, category, is_published, published_at, created_by)
       VALUES ($1, $2, $3, $4, CASE WHEN $4 THEN NOW() ELSE NULL END, $5)
       RETURNING *`,
      [data.title, data.body, data.category, Boolean(data.isPublished), actorUserId],
    );
    const n = res.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: n.is_published ? "PUBLISH_NOTICE" : "CREATE_NOTICE",
      entityType: "NOTICE",
      entityId: n.id,
      metadata: { title: n.title, category: n.category, isPublished: n.is_published },
      ipAddress,
    });

    await client.query("COMMIT");
    return {
      id: n.id,
      title: n.title,
      body: n.body,
      category: n.category,
      isPublished: n.is_published,
      publishedAt: n.published_at,
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function updateNotice(rawId, data, { actorUserId, actorRole, ipAddress }) {
  const noticeId = parsePositiveId(rawId, "notice ID");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const curRes = await client.query(
      "SELECT * FROM notices WHERE id = $1 LIMIT 1 FOR UPDATE",
      [noticeId],
    );
    if (curRes.rows.length === 0) {
      throw createHttpError(404, "Notice not found.");
    }
    const existing = curRes.rows[0];
    const nextPublished =
      typeof data.isPublished === "boolean" ? data.isPublished : existing.is_published;
    let nextPublishedAt = existing.published_at;
    if (nextPublished && !existing.is_published) {
      nextPublishedAt = new Date();
    } else if (!nextPublished) {
      nextPublishedAt = null;
    }

    const res = await client.query(
      `UPDATE notices
       SET title = $1,
           body = $2,
           category = $3,
           is_published = $4,
           published_at = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        data.title ?? existing.title,
        data.body ?? existing.body,
        data.category ?? existing.category,
        nextPublished,
        nextPublishedAt,
        noticeId,
      ],
    );
    const n = res.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action:
        existing.is_published !== n.is_published
          ? n.is_published
            ? "PUBLISH_NOTICE"
            : "UNPUBLISH_NOTICE"
          : "UPDATE_NOTICE",
      entityType: "NOTICE",
      entityId: n.id,
      metadata: { title: n.title, isPublished: n.is_published },
      ipAddress,
    });

    await client.query("COMMIT");
    return {
      id: n.id,
      title: n.title,
      body: n.body,
      category: n.category,
      isPublished: n.is_published,
      publishedAt: n.published_at,
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function deleteNotice(rawId, { actorUserId, actorRole, ipAddress }) {
  const noticeId = parsePositiveId(rawId, "notice ID");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query(
      "DELETE FROM notices WHERE id = $1 RETURNING id, title, category",
      [noticeId],
    );
    if (res.rows.length === 0) {
      throw createHttpError(404, "Notice not found.");
    }
    const deleted = res.rows[0];

    await writeAudit(client, {
      actorUserId,
      actorRole,
      action: "DELETE_NOTICE",
      entityType: "NOTICE",
      entityId: noticeId,
      metadata: { title: deleted.title, category: deleted.category },
      ipAddress,
    });

    await client.query("COMMIT");
    return deleted;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  ALLOWED_GRIEVANCE_TRANSITIONS,
  listTestCentres,
  createTestCentre,
  updateTestCentre,
  getGrievanceDetail,
  updateGrievanceStatus,
  getContactMessageDetail,
  replyToContactMessage,
  markContactReplyEmailSent,
  getReportsSummary,
  exportReportCsv,
  listAuditLogs,
  listNotices,
  createNotice,
  updateNotice,
  deleteNotice,
};
