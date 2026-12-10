const path = require("path");
const crypto = require("crypto");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { pool, testConnection } = require("../config/db");
const { ensureCoreTables } = require("../utils/coreTables");
const { ensureOtpTable } = require("../utils/otpTable");
const { ensureContactTable } = require("../utils/contactTable");
const { ensureGrievanceTable } = require("../utils/grievanceTable");
const { ensureAdminTables } = require("../utils/adminTables");

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to insert demo records when NODE_ENV=production.");
  }

  await testConnection();
  await ensureCoreTables();
  await Promise.all([ensureOtpTable(), ensureContactTable(), ensureGrievanceTable()]);
  await ensureAdminTables();

  // Never hardcode a predictable demo password in source code; read DEMO_STAFF_PASSWORD or generate per run.
  const rawDemoSecret =
    process.env.DEMO_STAFF_PASSWORD || `${crypto.randomBytes(12).toString("base64url")}Aa1!`;
  const demoPasswordHash = await bcrypt.hash(rawDemoSecret, 10);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const rolesRes = await client.query("SELECT id, role_name FROM roles");
    const roleMap = Object.fromEntries(rolesRes.rows.map((r) => [r.role_name, r.id]));

    // 1. Demo Test Centres
    const tc1Res = await client.query(
      `INSERT INTO test_centres (
         name, licence_number, state, district, address, contact_email, contact_mobile, status
       )
       VALUES (
         '[DEMO] Delhi Regional Metrology Test Centre',
         'DEMO-TC-DL-001',
         'Delhi',
         'New Delhi',
         'Plot 14, Industrial Area Phase II, Okhla, New Delhi',
         'delhi.lab.demo@maanaksetu.example',
         '9811001101',
         'ACTIVE'
       )
       ON CONFLICT (licence_number) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
    );
    const tc1Id = tc1Res.rows[0].id;

    await client.query(
      `INSERT INTO test_centres (
         name, licence_number, state, district, address, contact_email, contact_mobile, status
       )
       VALUES (
         '[DEMO] Pune Precision Calibration Lab',
         'DEMO-TC-MH-002',
         'Maharashtra',
         'Pune',
         'Sector 7, Bhosari MIDC, Pune, Maharashtra',
         'pune.lab.demo@maanaksetu.example',
         '9822002202',
         'ACTIVE'
       )
       ON CONFLICT (licence_number) DO UPDATE SET name = EXCLUDED.name`,
    );

    // 2. Demo Officer, GATC, Controller & Business users
    const staffDefs = [
      {
        role: "OFFICER",
        fullName: "[DEMO] Officer Rajesh Verma",
        email: "demo.officer@maanaksetu.example",
        mobile: "9810000101",
        status: "ACTIVE",
        empId: "DEMO-LMO-101",
        designation: "Legal Metrology Inspector",
        department: "Enforcement Division",
        state: "Maharashtra",
        district: "Pune",
        testCentreId: null,
      },
      {
        role: "GATC",
        fullName: "[DEMO] Lab Lead Priya Nair",
        email: "demo.gatc@maanaksetu.example",
        mobile: "9810000102",
        status: "ACTIVE",
        empId: "DEMO-GATC-201",
        designation: "Calibration Engineer",
        department: "GATC Laboratory Operations",
        state: "Delhi",
        district: "New Delhi",
        testCentreId: tc1Id,
      },
      {
        role: "CONTROLLER",
        fullName: "[DEMO] Controller Meera Deshmukh",
        email: "demo.controller@maanaksetu.example",
        mobile: "9810000103",
        status: "PENDING",
        empId: "DEMO-CTRL-301",
        designation: "State Approving Controller",
        department: "Directorate of Legal Metrology",
        state: "Maharashtra",
        district: "Mumbai",
        testCentreId: null,
      },
    ];

    const demoUserIds = {};
    for (const st of staffDefs) {
      let userRow = (
        await client.query("SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1", [st.email])
      ).rows[0];
      if (!userRow) {
        userRow = (
          await client.query(
            `INSERT INTO users (
               role_id, full_name, email, mobile, password_hash,
               email_verified, account_status, must_change_password
             )
             VALUES ($1, $2, $3, $4, $5, TRUE, $6, TRUE)
             RETURNING id`,
            [roleMap[st.role], st.fullName, st.email, st.mobile, demoPasswordHash, st.status],
          )
        ).rows[0];
      }
      demoUserIds[st.role] = userRow.id;

      await client.query(
        `INSERT INTO staff_profiles (
           user_id, employee_id, designation, department, state, district, test_centre_id
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id) DO NOTHING`,
        [
          userRow.id,
          st.empId,
          st.designation,
          st.department,
          st.state,
          st.district,
          st.testCentreId,
        ],
      );
    }

    let bizUser = (
      await client.query(
        "SELECT id FROM users WHERE LOWER(email) = 'demo.business@maanaksetu.example' LIMIT 1",
      )
    ).rows[0];
    if (!bizUser) {
      bizUser = (
        await client.query(
          `INSERT INTO users (
             role_id, full_name, email, mobile, password_hash,
             email_verified, account_status, must_change_password
           )
           VALUES ($1, '[DEMO] Vikram Sethi', 'demo.business@maanaksetu.example', '9810000104', $2, TRUE, 'ACTIVE', TRUE)
           RETURNING id`,
          [roleMap.BUSINESS, demoPasswordHash],
        )
      ).rows[0];
    }

    await client.query(
      `INSERT INTO businesses (
         user_id, business_name, business_type, registration_number, address, state, district, pincode
       )
       VALUES (
         $1,
         '[DEMO] Sethi Scales & Balances Pvt Ltd',
         'Manufacturer',
         'DEMO27AABCS1234',
         'Plot 42, Industrial Estate, Hadapsar, Pune',
         'Maharashtra',
         'Pune',
         '411028'
       )
       ON CONFLICT (user_id) DO NOTHING`,
      [bizUser.id],
    );

    // 3. Demo Grievances (including OPEN older than 7 days for Needs Attention panel)
    const demoGrievances = [
      {
        ref: "GRV-DEMO-000001",
        userId: bizUser.id,
        name: "[DEMO] Vikram Sethi",
        email: "demo.business@maanaksetu.example",
        mobile: "9810000104",
        certId: "MS-2026-000123",
        category: "Verification & Stamping",
        message: "[DEMO] Electronic scale verification appointment delayed beyond 10 days.",
        status: "OPEN",
        method: "ACCOUNT",
        daysAgo: 11,
      },
      {
        ref: "GRV-DEMO-000002",
        userId: null,
        name: "[DEMO] Citizen Anita Sharma",
        email: "demo.citizen1@maanaksetu.example",
        mobile: "9810000105",
        certId: "MS-2025-009001",
        category: "Short Weight / Faulty Instrument",
        message: "[DEMO] Petrol pump dispenser showing variance during market inspection.",
        status: "IN_REVIEW",
        method: "EMAIL_OTP",
        daysAgo: 4,
      },
      {
        ref: "GRV-DEMO-000003",
        userId: null,
        name: "[DEMO] Citizen Suresh Yadav",
        email: "demo.citizen2@maanaksetu.example",
        mobile: "9810000106",
        certId: null,
        category: "Instrument Calibration",
        message: "[DEMO] Calibration certificate QR code took too long to generate.",
        status: "RESOLVED",
        method: "EMAIL_OTP",
        daysAgo: 9,
      },
    ];

    for (const g of demoGrievances) {
      const existingGrv = await client.query(
        "SELECT id FROM grievances WHERE reference_code = $1 LIMIT 1",
        [g.ref],
      );
      if (existingGrv.rows.length === 0) {
        const gIns = await client.query(
          `INSERT INTO grievances (
             reference_code, user_id, full_name, email, mobile, certificate_id,
             category, message, status, verification_method, created_at, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             NOW() - ($11 || ' days')::INTERVAL, NOW() - ($11 || ' days')::INTERVAL
           )
           RETURNING id`,
          [
            g.ref,
            g.userId,
            g.name,
            g.email,
            g.mobile,
            g.certId,
            g.category,
            g.message,
            g.status,
            g.method,
            String(g.daysAgo),
          ],
        );

        if (g.status !== "OPEN") {
          await client.query(
            `INSERT INTO grievance_updates (grievance_id, old_status, new_status, remarks, updated_by)
             VALUES ($1, 'OPEN', $2, '[DEMO] Assigned to regional metrology team.', $3)`,
            [gIns.rows[0].id, g.status, demoUserIds.OFFICER],
          );
        }
      }
    }

    // 4. Demo Contact Messages
    const demoContacts = [
      {
        ref: "MSC-DEMO-000001",
        userId: bizUser.id,
        name: "[DEMO] Vikram Sethi",
        email: "demo.business@maanaksetu.example",
        mobile: "9810000104",
        subject: "Licence & Registration",
        message: "[DEMO] Requesting guidance on renewing weighbridge certificate online.",
      },
      {
        ref: "MSC-DEMO-000002",
        userId: null,
        name: "[DEMO] Neha Kulkarni",
        email: "demo.visitor@maanaksetu.example",
        mobile: "9810000107",
        subject: "GATC Empanelment",
        message: "[DEMO] Enquiry regarding documentation needed for GATC accreditation.",
      },
    ];

    for (const c of demoContacts) {
      await client.query(
        `INSERT INTO contact_messages (reference_code, user_id, full_name, email, mobile, subject, message)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (reference_code) DO NOTHING`,
        [c.ref, c.userId, c.name, c.email, c.mobile, c.subject, c.message],
      );
    }

    // 5. Demo Official Notices (published & draft)
    const demoNotices = [
      {
        title: "[DEMO] Mandatory QR-code verification schedule for electronic scales",
        body: "[DEMO] All commercial Class-III weighing instruments must display valid QR verification labels by the notified deadline.",
        category: "Circulars & Orders",
        published: true,
        daysAgo: 2,
      },
      {
        title: "[DEMO] Special inspection drive for fuel dispensers across districts",
        body: "[DEMO] Regional Legal Metrology Officers will conduct surprise calibration checks across highway fuel stations.",
        category: "Verification Drives",
        published: true,
        daysAgo: 6,
      },
      {
        title: "[DEMO] Empanelment guidelines for Government Approved Test Centres (GATC)",
        body: "[DEMO] Updated NABL traceability and calibration equipment checklist for new GATC applicants.",
        category: "GATC Empanelment",
        published: true,
        daysAgo: 12,
      },
      {
        title: "[DEMO] Draft internal SOP for weighbridge sealing kits",
        body: "[DEMO] Internal draft notice awaiting final approval before portal publication.",
        category: "Public Advisories",
        published: false,
        daysAgo: 1,
      },
    ];

    for (const n of demoNotices) {
      const exists = await client.query("SELECT id FROM notices WHERE title = $1 LIMIT 1", [n.title]);
      if (exists.rows.length === 0) {
        await client.query(
          `INSERT INTO notices (title, body, category, is_published, published_at, created_by)
           VALUES (
             $1, $2, $3, $4,
             CASE WHEN $4 THEN NOW() - ($5 || ' days')::INTERVAL ELSE NULL END,
             $6
           )`,
          [
            n.title,
            n.body,
            n.category,
            n.published,
            String(n.daysAgo),
            demoUserIds.CONTROLLER,
          ],
        );
      }
    }

    // 6. Initial Audit Log row
    await client.query(
      `INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, metadata)
       VALUES ($1, 'ADMIN', 'SEED_DEMO', 'SYSTEM', 'demo', $2::jsonb)`,
      [
        demoUserIds.CONTROLLER,
        JSON.stringify({ note: "Seeded clearly marked [DEMO] sample records" }),
      ],
    );

    await client.query("COMMIT");
    console.log("Seeded [DEMO] test centres, staff users, business, grievances, contacts, and notices.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("seed:demo failed:", err.message);
  process.exit(1);
});
