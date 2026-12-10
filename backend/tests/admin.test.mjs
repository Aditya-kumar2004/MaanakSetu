import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const dotenv = require("dotenv");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const request = require("supertest");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const TEST_DB_NAME = "maanaksetu_test_suite";
process.env.NODE_ENV = "test";
process.env.DB_NAME = TEST_DB_NAME;
process.env.JWT_SECRET = process.env.JWT_SECRET || "maanaksetu_vitest_secret_key";
// Keep Vitest deterministic and offline — never send real emails during tests
process.env.SMTP_HOST = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";

const adminPgCfg = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: "postgres",
};

let pool;
let app;
let primaryAdmin;
let officerUser;
let businessUser;
let adminToken;
let officerToken;
let businessToken;
let seededGrievanceId;
let seededContactId;

const ADMIN_ROUTES = [
  ["get", "/api/admin/overview"],
  ["get", "/api/admin/users"],
  ["get", "/api/admin/users/1"],
  ["post", "/api/admin/users"],
  ["patch", "/api/admin/users/1/status"],
  ["post", "/api/admin/users/1/reset-password"],
  ["get", "/api/admin/businesses"],
  ["post", "/api/admin/businesses"],
  ["get", "/api/admin/businesses/1"],
  ["get", "/api/admin/test-centres"],
  ["post", "/api/admin/test-centres"],
  ["patch", "/api/admin/test-centres/1"],
  ["get", "/api/admin/grievances/1"],
  ["patch", "/api/admin/grievances/1/status"],
  ["get", "/api/admin/contact-messages/1"],
  ["post", "/api/admin/contact-messages/1/reply"],
  ["get", "/api/admin/reports/summary"],
  ["get", "/api/admin/reports/export/users"],
  ["get", "/api/admin/audit-logs"],
  ["get", "/api/admin/notices"],
  ["post", "/api/admin/notices"],
  ["patch", "/api/admin/notices/1"],
  ["delete", "/api/admin/notices/1"],
];

beforeAll(async () => {
  const setupPool = new Pool(adminPgCfg);
  try {
    await setupPool.query(
      `SELECT pg_terminate_backend(pid)
       FROM pg_stat_activity
       WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [TEST_DB_NAME],
    );
    await setupPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
  } finally {
    await setupPool.end();
  }

  const db = require("../config/db");
  pool = db.pool;
  await db.testConnection();

  const { ensureCoreTables } = require("../utils/coreTables");
  const { ensureOtpTable } = require("../utils/otpTable");
  const { ensureContactTable } = require("../utils/contactTable");
  const { ensureGrievanceTable } = require("../utils/grievanceTable");
  const { ensureAdminTables } = require("../utils/adminTables");

  await ensureCoreTables();
  await Promise.all([ensureOtpTable(), ensureContactTable(), ensureGrievanceTable()]);
  await ensureAdminTables();

  const { createApp } = require("../app");
  app = createApp({ enableRateLimit: false });

  const rolesRes = await pool.query("SELECT id, role_name FROM roles");
  const roleMap = Object.fromEntries(rolesRes.rows.map((r) => [r.role_name, r.id]));

  const pwdHash = await bcrypt.hash("SuiteStrongPass123!", 8);

  primaryAdmin = (
    await pool.query(
      `INSERT INTO users (role_id, full_name, email, mobile, password_hash, email_verified, account_status)
       VALUES ($1, 'Suite Admin', 'suite.admin@example.com', '9900000001', $2, TRUE, 'ACTIVE')
       RETURNING id, email, role_name`,
      [roleMap.ADMIN, pwdHash],
    )
  ).rows[0];

  officerUser = (
    await pool.query(
      `INSERT INTO users (role_id, full_name, email, mobile, password_hash, email_verified, account_status)
       VALUES ($1, 'Suite Officer', 'suite.officer@example.com', '9900000002', $2, TRUE, 'ACTIVE')
       RETURNING id, email, role_name`,
      [roleMap.OFFICER, pwdHash],
    )
  ).rows[0];

  businessUser = (
    await pool.query(
      `INSERT INTO users (role_id, full_name, email, mobile, password_hash, email_verified, account_status)
       VALUES ($1, 'Suite Business', 'suite.biz@example.com', '9900000003', $2, TRUE, 'ACTIVE')
       RETURNING id, email, role_name`,
      [roleMap.BUSINESS, pwdHash],
    )
  ).rows[0];

  await pool.query(
    `INSERT INTO businesses (user_id, business_name, business_type, registration_number, address, state, district, pincode)
     VALUES ($1, 'Suite Precision Scales', 'Manufacturer', '27SUITE1234F1Z1', 'Plot 9, Industrial Area, Pune', 'Maharashtra', 'Pune', '411001')`,
    [businessUser.id],
  );

  const grvRow = (
    await pool.query(
      `INSERT INTO grievances (reference_code, user_id, full_name, email, mobile, category, message, status, verification_method)
       VALUES ('GRV-2026-000101', $1, 'Suite Business', 'suite.biz@example.com', '9900000003', 'Verification & Stamping', 'Suite test grievance record.', 'OPEN', 'ACCOUNT')
       RETURNING id`,
      [businessUser.id],
    )
  ).rows[0];
  seededGrievanceId = grvRow.id;

  const contactRow = (
    await pool.query(
      `INSERT INTO contact_messages (reference_code, user_id, full_name, email, subject, message)
       VALUES ('MSC-2026-000101', $1, 'Suite Business', 'suite.biz@example.com', 'Support', 'Suite test contact message.')
       RETURNING id`,
      [businessUser.id],
    )
  ).rows[0];
  seededContactId = contactRow.id;

  adminToken = jwt.sign({ userId: primaryAdmin.id, role: "ADMIN" }, process.env.JWT_SECRET);
  officerToken = jwt.sign({ userId: officerUser.id, role: "OFFICER" }, process.env.JWT_SECRET);
  businessToken = jwt.sign({ userId: businessUser.id, role: "BUSINESS" }, process.env.JWT_SECRET);
});

afterAll(async () => {
  if (pool) {
    await pool.end();
  }
  const cleanupPool = new Pool(adminPgCfg);
  try {
    await cleanupPool.query(
      `SELECT pg_terminate_backend(pid)
       FROM pg_stat_activity
       WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [TEST_DB_NAME],
    );
    await cleanupPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
  } finally {
    await cleanupPool.end();
  }
});

describe("Admin Dashboard Backend RBAC, Validation, Business Rules & Audit Trail", () => {
  it("returns 401 when Authorization token is missing on /api/admin routes", async () => {
    for (const [method, routePath] of ADMIN_ROUTES) {
      const res = await request(app)[method](routePath);
      expect(res.status).toBe(401);
    }
  });

  it("returns 403 for non-admin roles (OFFICER & BUSINESS) on every /api/admin route", async () => {
    for (const [method, routePath] of ADMIN_ROUTES) {
      const officerRes = await request(app)
        [method](routePath)
        .set("Authorization", `Bearer ${officerToken}`);
      expect(officerRes.status).toBe(403);

      const bizRes = await request(app)
        [method](routePath)
        .set("Authorization", `Bearer ${businessToken}`);
      expect(bizRes.status).toBe(403);
    }
  });

  it("validates staff user creation, enforces unique email/mobile, and sets mustChangePassword", async () => {
    const invalidRes = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "X",
        email: "not-an-email",
        mobile: "12345",
        role: "OFFICER",
      });
    expect(invalidRes.status).toBe(400);

    const createdRes = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Controller Anita Rao",
        email: "controller.anita@example.com",
        mobile: "9900000010",
        role: "CONTROLLER",
        employeeId: "CTRL-101",
        designation: "Approving Controller",
        department: "Legal Metrology HQ",
        state: "Karnataka",
        district: "Bengaluru",
        testCentreId: null,
      });

    expect(createdRes.status).toBe(201);
    expect(createdRes.body.user.role).toBe("CONTROLLER");
    expect(createdRes.body.user.mustChangePassword).toBe(true);
    expect(createdRes.body.user.password_hash).toBeUndefined();

    // Duplicate email rejected with 409
    const dupEmailRes = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Duplicate Email User",
        email: "controller.anita@example.com",
        mobile: "9900000011",
        role: "OFFICER",
        employeeId: "LMO-102",
        designation: "Inspector",
        department: "Field Ops",
        state: "Karnataka",
        district: "Mysuru",
        testCentreId: null,
      });
    expect(dupEmailRes.status).toBe(409);

    // Duplicate mobile rejected with 409
    const dupMobileRes = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Duplicate Mobile User",
        email: "lmo.unique@example.com",
        mobile: "9900000010",
        role: "OFFICER",
        employeeId: "LMO-103",
        designation: "Inspector",
        department: "Field Ops",
        state: "Karnataka",
        district: "Mysuru",
        testCentreId: null,
      });
    expect(dupMobileRes.status).toBe(409);
  });

  it("prevents an admin from suspending themselves or the last active admin", async () => {
    const selfSuspend = await request(app)
      .patch(`/api/admin/users/${primaryAdmin.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "SUSPENDED", reason: "Testing self-suspend protection" });
    expect(selfSuspend.status).toBe(400);

    // Create a second admin and have second admin suspend the first while 2 exist -> succeeds,
    // then prevent suspending the remaining last active admin.
    const secondAdminRes = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Second Admin",
        email: "second.admin@example.com",
        mobile: "9900000022",
        role: "ADMIN",
        employeeId: "ADM-202",
        designation: "Deputy Administrator",
        department: "HQ",
        state: "Delhi",
        district: "New Delhi",
        testCentreId: null,
      });
    expect(secondAdminRes.status).toBe(201);
    const secondAdminId = secondAdminRes.body.user.id;
    const secondAdminToken = jwt.sign(
      { userId: secondAdminId, role: "ADMIN" },
      process.env.JWT_SECRET,
    );

    // Suspend primaryAdmin using secondAdmin -> allowed while 2 active admins exist
    const suspendFirst = await request(app)
      .patch(`/api/admin/users/${primaryAdmin.id}/status`)
      .set("Authorization", `Bearer ${secondAdminToken}`)
      .send({ status: "SUSPENDED", reason: "Rotating admin seat" });
    expect(suspendFirst.status).toBe(200);

    // Direct check of last-active-admin guard when only secondAdmin remains ACTIVE
    const { updateUserStatus } = require("../services/adminUsersService");
    await expect(
      updateUserStatus(
        secondAdminId,
        { status: "SUSPENDED", reason: "Trying to suspend last active admin" },
        { actorUserId: 999999, actorRole: "ADMIN", ipAddress: null },
      ),
    ).rejects.toThrow(/last active administrator/i);

    // Now primaryAdmin token itself must get 403 because account is SUSPENDED
    const suspendedCheck = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(suspendedCheck.status).toBe(403);

    // Restore primaryAdmin before remaining tests
    const restoreFirst = await request(app)
      .patch(`/api/admin/users/${primaryAdmin.id}/status`)
      .set("Authorization", `Bearer ${secondAdminToken}`)
      .send({ status: "ACTIVE", reason: "Restoring primary admin" });
    expect(restoreFirst.status).toBe(200);
  });

  it("enforces valid and invalid grievance status transitions with grievance_updates and audit logs", async () => {
    // Invalid jump: OPEN -> RESOLVED
    const invalidJump = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "RESOLVED", remarks: "Skipping IN_REVIEW" });
    expect(invalidJump.status).toBe(400);

    // Valid: OPEN -> IN_REVIEW
    const toReview = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "IN_REVIEW", remarks: "Assigned to officer for inspection" });
    expect(toReview.status).toBe(200);
    expect(toReview.body.grievance.status).toBe("IN_REVIEW");

    // Valid: IN_REVIEW -> RESOLVED
    const toResolved = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "RESOLVED", remarks: "Calibration verified and rectified" });
    expect(toResolved.status).toBe(200);

    // Valid reopen: RESOLVED -> IN_REVIEW
    const reopen = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "IN_REVIEW", remarks: "Reopened for supplementary check" });
    expect(reopen.status).toBe(200);

    // Move to RESOLVED -> CLOSED and block reopening from CLOSED
    await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "RESOLVED", remarks: "Final resolution confirmed" });

    const toClosed = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "CLOSED", remarks: "Closing resolved grievance" });
    expect(toClosed.status).toBe(200);

    const closedInvalid = await request(app)
      .patch(`/api/admin/grievances/${seededGrievanceId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "IN_REVIEW", remarks: "Attempt reopen after closed" });
    expect(closedInvalid.status).toBe(400);

    const detail = await request(app)
      .get(`/api/admin/grievances/${seededGrievanceId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.history.length).toBeGreaterThanOrEqual(5);
  });

  it("writes immutable audit logs that cannot be updated or deleted", async () => {
    const logsRes = await request(app)
      .get("/api/admin/audit-logs?limit=10")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.items.length).toBeGreaterThan(0);

    await expect(pool.query("UPDATE audit_logs SET action = 'TAMPERED'")).rejects.toThrow(
      /immutable/i,
    );
    await expect(pool.query("DELETE FROM audit_logs")).rejects.toThrow(/immutable/i);

    const noDeleteEndpoint = await request(app)
      .delete("/api/admin/audit-logs/1")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(noDeleteEndpoint.status).toBe(404);
  });

  it("enforces password change rules and clears mustChangePassword on POST /api/auth/change-password", async () => {
    await pool.query("UPDATE users SET must_change_password = TRUE WHERE id = $1", [officerUser.id]);

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ identifier: officerUser.email, password: "SuiteStrongPass123!" });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.mustChangePassword).toBe(true);

    // Wrong current password
    const wrongCur = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ currentPassword: "WrongPassword1!", newPassword: "UpdatedStrongPass9!" });
    expect(wrongCur.status).toBe(400);

    // Weak new password
    const weakPwd = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ currentPassword: "SuiteStrongPass123!", newPassword: "weak" });
    expect(weakPwd.status).toBe(400);

    // Valid password change
    const okChange = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ currentPassword: "SuiteStrongPass123!", newPassword: "UpdatedStrongPass9!" });
    expect(okChange.status).toBe(200);
    expect(okChange.body.mustChangePassword).toBe(false);

    const afterLogin = await request(app)
      .post("/api/auth/login")
      .send({ identifier: officerUser.email, password: "UpdatedStrongPass9!" });
    expect(afterLogin.status).toBe(200);
    expect(afterLogin.body.user.mustChangePassword).toBe(false);
  });

  it("exposes /health DB check and filters public /api/notices to published items only", async () => {
    await request(app)
      .post("/api/admin/notices")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Published Portal Order 2026",
        body: "This published circular must appear on public GET /api/notices.",
        category: "Circulars & Orders",
        isPublished: true,
      });

    await request(app)
      .post("/api/admin/notices")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Unpublished Draft Order 2026",
        body: "Draft text that must remain hidden from public GET /api/notices.",
        category: "Circulars & Orders",
        isPublished: false,
      });

    const healthRes = await request(app).get("/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.database).toBe("connected");

    const publicRes = await request(app).get("/api/notices");
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.items.length).toBe(1);
    expect(publicRes.body.items[0].title).toBe("Published Portal Order 2026");
  });

  it("supports users district filter + role summary and POST /api/admin/businesses + business status filter", async () => {
    const usersRes = await request(app)
      .get("/api/admin/users?district=Bengaluru")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.summary?.roles?.CONTROLLER?.total).toBeGreaterThanOrEqual(1);
    expect(usersRes.body.districts).toContain("Bengaluru");
    expect(usersRes.body.items.some((u) => u.email === "controller.anita@example.com")).toBe(true);

    const invalidBiz = await request(app)
      .post("/api/admin/businesses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fullName: "No", email: "bad", mobile: "123" });
    expect(invalidBiz.status).toBe(400);

    const createBiz = await request(app)
      .post("/api/admin/businesses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Rajesh Bansal",
        email: "contact@xyzweighing.test",
        mobile: "9876543210",
        businessName: "XYZ Weighing Solutions",
        businessType: "Manufacturer",
        registrationNumber: "LM-2026-01457",
        address: "Plot 12, Industrial Estate, New Delhi",
        state: "Delhi",
        district: "New Delhi",
        pincode: "110020",
        accountStatus: "PENDING",
      });
    expect(createBiz.status).toBe(201);
    expect(createBiz.body.business.businessName).toBe("XYZ Weighing Solutions");
    expect(createBiz.body.business.ownerStatus).toBe("PENDING");

    const filteredBiz = await request(app)
      .get("/api/admin/businesses?state=Delhi&status=PENDING")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(filteredBiz.status).toBe(200);
    expect(filteredBiz.body.summary.pending).toBeGreaterThanOrEqual(1);
    expect(filteredBiz.body.districts).toContain("New Delhi");
    expect(filteredBiz.body.items.some((b) => b.businessName === "XYZ Weighing Solutions")).toBe(
      true,
    );
  });

  it("allows authenticated user to update profile, avatar, and admin settings with audit log", async () => {
    const res = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Primary Portal Admin",
        mobile: "9900000001",
        designation: "Chief System Admin",
        department: "Legal Metrology HQ",
        state: "Delhi",
        district: "New Delhi",
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const badAvatar = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ avatarUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" });
    expect(badAvatar.status).toBe(400);

    const tinyPngDataUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const avatarRes = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ avatarUrl: tinyPngDataUrl });
    expect(avatarRes.status).toBe(200);

    const settingsRes = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        adminSettings: {
          defaultPageSize: 20,
          defaultLandingRoute: "/admin/grievances",
          grievanceSlaDays: 14,
          emailReplySignature: "Chief Legal Metrology Desk",
        },
      });
    expect(settingsRes.status).toBe(200);

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.fullName).toBe("Primary Portal Admin");
    expect(meRes.body.user.avatarUrl).toBe(tinyPngDataUrl);
    expect(meRes.body.user.adminSettings?.defaultPageSize).toBe(20);
    expect(meRes.body.user.adminSettings?.defaultLandingRoute).toBe("/admin/grievances");

    const removeAvatarRes = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ avatarUrl: null });
    expect(removeAvatarRes.status).toBe(200);

    const meAfterRemove = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(meAfterRemove.body.user.avatarUrl).toBeNull();

    const auditCheck = await pool.query(
      "SELECT action FROM audit_logs WHERE action IN ('UPDATE_PROFILE', 'UPDATE_ADMIN_SETTINGS') AND entity_id = $1",
      [String(primaryAdmin.id)],
    );
    const actions = new Set(auditCheck.rows.map((r) => r.action));
    expect(actions.has("UPDATE_PROFILE")).toBe(true);
    expect(actions.has("UPDATE_ADMIN_SETTINGS")).toBe(true);
  });

  it("validates, persists, lists, and audits admin replies to contact enquiries", async () => {
    const shortRes = await request(app)
      .post(`/api/admin/contact-messages/${seededContactId}/reply`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ subject: "Re: Support", message: "Ok" });
    expect(shortRes.status).toBe(400);

    const missingRes = await request(app)
      .post("/api/admin/contact-messages/999999/reply")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ message: "Valid enquiry response body." });
    expect(missingRes.status).toBe(404);

    const replyRes = await request(app)
      .post(`/api/admin/contact-messages/${seededContactId}/reply`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        subject: "Re: Support (MSC-2026-000101)",
        message: "We have reviewed your GATC verification request and updated your record.",
      });
    expect(replyRes.status).toBe(201);
    expect(replyRes.body.success).toBe(true);
    expect(replyRes.body.reply.recipient_email).toBe("suite.biz@example.com");

    const detailRes = await request(app)
      .get(`/api/admin/contact-messages/${seededContactId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.contactMessage.reference_code).toBe("MSC-2026-000101");
    expect(Array.isArray(detailRes.body.replies)).toBe(true);
    expect(detailRes.body.replies.length).toBeGreaterThanOrEqual(1);
    expect(detailRes.body.replies[0].subject).toBe("Re: Support (MSC-2026-000101)");

    const listRes = await request(app)
      .get("/api/contact")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    const matched = listRes.body.items.find((item) => item.id === seededContactId);
    expect(matched?.reply_count).toBeGreaterThanOrEqual(1);
    expect(listRes.body.summary?.replied).toBeGreaterThanOrEqual(1);
    expect(listRes.body.subjects).toContain("Support");

    await pool.query(
      `INSERT INTO contact_messages (reference_code, full_name, email, subject, message)
       VALUES ('MSC-2026-000102', 'Aarav Visitor', 'aarav@example.com', 'Technical Issue', 'Pending enquiry test message.')`,
    );

    const pendingRes = await request(app)
      .get("/api/contact?status=PENDING&sort=name_asc")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.items.every((item) => Number(item.reply_count) === 0)).toBe(true);
    expect(pendingRes.body.items.some((item) => item.reference_code === "MSC-2026-000102")).toBe(
      true,
    );

    const repliedRes = await request(app)
      .get("/api/contact?status=REPLIED&subject=Support&sort=replied_first")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(repliedRes.status).toBe(200);
    expect(repliedRes.body.items.every((item) => Number(item.reply_count) > 0)).toBe(true);
    expect(repliedRes.body.summary?.pending).toBeGreaterThanOrEqual(1);

    const badStatusRes = await request(app)
      .get("/api/contact?status=INVALID")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(badStatusRes.status).toBe(400);

    const auditCheck = await pool.query(
      "SELECT action FROM audit_logs WHERE action = 'REPLY_CONTACT_MESSAGE' AND entity_id = $1",
      [String(seededContactId)],
    );
    expect(auditCheck.rows.length).toBeGreaterThanOrEqual(1);
  });

  it("generates mobile-responsive HTML email markup with viewport meta and fluid layout rules", () => {
    const { buildBrandedEmailHtml } = require("../utils/mailer");
    const html = buildBrandedEmailHtml({
      title: "Official Response to Your Enquiry",
      subtitle: "Reference MSC-2026-000101",
      hasLogo: true,
      bodyHtml:
        '<table class="email-kv-table"><tr><td class="email-kv-label">Email</td><td class="email-kv-val email-break">very.long.citizen.address@example.org</td></tr></table>',
    });

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('name="viewport"');
    expect(html).toContain("@media only screen and (max-width: 600px)");
    expect(html).toContain(".email-kv-table");
    expect(html).toContain("max-width: 600px");
    expect(html).toContain("overflow-wrap: anywhere");
    expect(html).not.toContain("Legal Metrology Prototype");
  });
});
