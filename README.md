<div align="center">

  <img
    src="./docs/readme-banner.png"
    alt="Ministry of Consumer Affairs, Food and Public Distribution | MaanakSetu – Trust in Every Measurement"
    width="620"
  />

  <h1>MaanakSetu &mdash; Trust in Every Measurement</h1>
  <p>
    <strong>Digital Platform for Legal Metrology Registration, Verification, Inspection &amp; QR Certification</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20TanStack%20Start-082B70?style=flat-square" alt="React 19 + TanStack Start" />
    <img src="https://img.shields.io/badge/Styling-Tailwind%20CSS%20v4-F58220?style=flat-square" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%205-138A3D?style=flat-square" alt="Node.js + Express 5" />
    <img src="https://img.shields.io/badge/Database-PostgreSQL%2018-336791?style=flat-square" alt="PostgreSQL 18" />
    <img src="https://img.shields.io/badge/Email-Nodemailer%20SMTP-082B70?style=flat-square" alt="Nodemailer SMTP" />
    <img src="https://img.shields.io/badge/i18n-English%20%26%20Hindi-F58220?style=flat-square" alt="English and Hindi" />
  </p>

</div>

> **Disclaimer:** MaanakSetu is a government-domain prototype/academic project developed to model the end-to-end Legal Metrology workflow. It is **not** an officially affiliated or production Government of India portal.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [User Roles](#user-roles)
3. [Development Progress](#development-progress)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [PostgreSQL Database Schema](#postgresql-database-schema)
7. [API Reference](#api-reference)
8. [Local Setup &amp; Running](#local-setup--running)
9. [Verification &amp; Quality Checks](#verification--quality-checks)

---

## Project Overview

**MaanakSetu** digitizes the lifecycle of registering, verifying, calibrating, and certifying weighing and measuring instruments under Legal Metrology. It connects businesses, Legal Metrology Officers (LMO), Government Approved Test Centres (GATC), and administrators on a unified bilingual (**English &amp; Hindi**) web platform featuring Email OTP verification, role-aware JWT authentication, QR certificate verification workflows, and automated SMTP notifications.

---

## User Roles

| Role | Access Provisioning | Core Responsibilities |
| :--- | :--- | :--- |
| **BUSINESS** | Self-registration with Email OTP (`/register`) | Register enterprise profile, register instruments, submit verification applications, track status, download QR certificates |
| **OFFICER (LMO)** | Provisioned by Administrator | Review assigned applications, schedule inspections, record inspection results, approve or reject verifications |
| **GATC** | Provisioned by Administrator | Manage testing requests, perform laboratory calibration/testing, upload calibration &amp; test reports |
| **CONTROLLER** | Provisioned by Administrator | Approving Authority oversight, countersigning verifications, reviewing regional escalation orders |
| **ADMIN** | Seeded (`npm run seed:admin`) / Admin UI | Manage users, businesses, test centres, grievances, notices, reports, CSV exports, and immutable audit logs (`/admin`) |

---

## Development Progress

### Completed So Far

- [x] **Bilingual Responsive Portal (`English` &amp; `Hindi`)**
  - Full English and Hindi localization ([en.js](./frontend/src/i18n/en.js), [hi.js](./frontend/src/i18n/hi.js)) with persistent language (`maanaksetu-lang`) and accessibility font scaling (`maanaksetu-scale`, `A+ / A / A-`) in [SiteProvider.jsx](./frontend/src/i18n/SiteProvider.jsx) applied synchronously before hydration.
  - Public landing sections, portal search bar, notices directory, FAQs, QR security showcase, and informational subpages (`/info/$page`).
- [x] **Single-Screen Auth Views &amp; Custom Visual Branding**
  - Fitted single-viewport layouts with zero vertical scroll across compact laptop and desktop screens for both `/login` and `/register`.
  - Custom scenic `/register` backdrop ([register-backdrop.jpg](./frontend/public/images/register-backdrop.jpg)), verification scale/certificate illustration, Ministry + MaanakSetu lockup banner, and rich green/navy/red status toasts ([sonner.jsx](./frontend/src/components/ui/sonner.jsx)).
- [x] **Express 5 REST API &amp; PostgreSQL 18 Integration**
  - Connected backend ([server.js](./backend/server.js), [db.js](./backend/config/db.js)) to local PostgreSQL 18 (`maanaksetu`) with Zod v4 request validation, bcryptjs hashing, JWT middleware ([authMiddleware.js](./backend/middleware/authMiddleware.js)), and CORS configured for `http://localhost:8080`.
- [x] **Email OTP Verification &amp; 3-Step Business Registration**
  - Implemented `POST /api/auth/send-email-otp` and `POST /api/auth/verify-email-otp` backed by `otp_verifications` (6-digit cryptographic OTP, bcrypt hash, 45s resend cooldown, 5-attempt cap, single-use token).
  - Server-side enforcement inside `POST /api/auth/register` transactions inserting both `users` (`email_verified = TRUE`) and `businesses`, then redirecting users straight to `/login`.
  - Added in-page Terms &amp; Conditions and Privacy Policy modal dialogs alongside `sessionStorage` draft persistence so filled form fields and verified email state survive navigation/reloads.
- [x] **Unified Role-Based Login (`/login`), 60s Captcha &amp; Forgot Password Reset (`/forgot-password`)**
  - Single login form accepting Email or 10-digit Mobile + Password + auto-expiring **60-second Captcha** ([CaptchaField.jsx](./frontend/src/components/common/CaptchaField.jsx)); backend auto-resolves the user's role from PostgreSQL (`users` joined with `roles`), returns a signed JWT, and routes to `/dashboard/$role`.
  - Built `/forgot-password` flow: users enter registered email, new password, and confirm password (with live 5-rule checklist), receive a 6-digit `RESET_PASSWORD` OTP via email, and upon OTP verification `resetPasswordWithOtp` updates `users.password_hash` &amp; `updated_at` inside a PostgreSQL transaction before showing a sparkling green confirmation greeting modal and emailing a confirmation notice.
- [x] **PostgreSQL Role Sync Trigger**
  - Added `users.role_name` kept synchronized with `roles(id)` automatically via `sync_user_role_name()` and `trg_users_sync_role_name` ([add_user_role_name.sql](./backend/sql/add_user_role_name.sql)).
- [x] **Contact Us &amp; Grievance Portal (`/contact` &amp; `/info/grievance`) with Branded SMTP Mailer**
  - Connected `/contact` (`POST /api/contact`) to log enquiries (`MSC-2026-xxxxxx`) in `contact_messages`, and `/info/grievance` (`POST /api/grievances`) to log grievances (`GRV-2026-xxxxxx`) in `grievances` with PostgreSQL rate limiting (`60s` cooldown + max `5/hour` per email).
  - Guest grievance submitters must verify their email via `GRIEVANCE` Email OTP (`POST /api/grievances/send-otp` &amp; `POST /api/grievances/verify-otp`) consumed atomically inside the submission transaction, while matching signed-in accounts verify directly (`ACCOUNT`).
  - Dispatches branded HTML emails asynchronously via a pooled, startup-warmed `nodemailer` transport ([mailer.js](./backend/utils/mailer.js)) with inline `cid:` Ministry &amp; MaanakSetu logo artwork (confirmation to user + support notification to `SMTP_USER` with `replyTo`).
- [x] **Role-Scoped Dashboard Records (`/dashboard/$role`) &amp; Custom 404 Page**
  - Connected [dashboard.$role.jsx](./frontend/src/routes/dashboard.$role.jsx) to live paginated `GET /api/contact` and `GET /api/grievances` endpoints ([supportRecords.js](./backend/utils/supportRecords.js)) with server-side pagination (`?page=1&amp;limit=20`), search, grievance status filters, and composite PostgreSQL indexes: `ADMIN` and `OFFICER` view all submissions joined with user/business details, while regular users view their own.
  - Added branded MaanakSetu 404 Not Found page ([NotFoundPage.jsx](./frontend/src/components/common/NotFoundPage.jsx)) wired via `notFoundComponent` in [\_\_root.jsx](./frontend/src/routes/__root.jsx), plus pure-JS `routeTree.gen.js` cleanup hooks in [vite.config.js](./frontend/vite.config.js).
- [x] **Full Admin Dashboard (`/admin`), Security Hardening &amp; Live Notices**
  - Built complete `/admin` panel (Overview analytics/charts, Users management + staff provisioning with temporary passwords, Businesses creation &amp; filters, Officers &amp; Test Centres CRUD, Grievances status transitions + timeline + email notifications, Contact inbox, Summary Reports + sanitized CSV exports, Immutable Audit Logs, Notices publisher replacing mock notices on `/` and `/info/notices`, and 4-tab Profile/Settings/Security workspace enforcing `mustChangePassword`).
  - Added **Official Contact Enquiry Replies** backed by `contact_replies` (`POST /api/admin/contact-messages/:id/reply`), reply status/subject/sort filters, clickable summary KPIs, and branded reply email delivery from the Admin drawer ([ContactsAdminView.jsx](./frontend/src/components/admin/ContactsAdminView.jsx)).
  - Added **Admin Profile Photo Upload** (`avatar_url`), persistent **Admin Settings** (`admin_settings` JSONB via `PATCH /api/auth/profile`), live Portal Scope overview, and green email-verified tick badges across Admin profile &amp; user/business tables ([ProfileSecurityView.jsx](./frontend/src/components/admin/ProfileSecurityView.jsx), [AdminUi.jsx](./frontend/src/components/admin/AdminUi.jsx)).
  - Standardized portal branding via `PortalBrandLockup` ([ministry-emblem.png](./frontend/public/images/ministry-emblem.png) + [maanaksetu-logo.webp](./frontend/public/images/maanaksetu-logo.webp)), high-contrast India Gate wireframe sidebar artwork ([admin-sidebar-monument.jpg](./frontend/public/images/admin-sidebar-monument.jpg)), unified sectioned creation/edit modals with Indian States/UTs autocomplete, and React portals lifting modals/drawers cleanly above the sticky Admin top bar.
  - Hardened Express 5 with `helmet`, `express-rate-limit`, live DB `/health` check (`SELECT 1`), transactional `writeAudit()` logs, and PostgreSQL trigger blocking `UPDATE`/`DELETE` on `audit_logs`.
  - Added `npm run seed:admin` and `npm run seed:demo` scripts plus `CONTROLLER` role and placeholder dashboard.
- [x] **Cross-Device Web &amp; Responsive HTML Email Support**
  - Made public, auth, role-dashboard, and `/admin` views responsive across mobile/tablet/desktop viewports (`overflow-x: clip`, fluid header lockup, mobile drawer search, stacked filter bars, and responsive detail drawers).
  - Upgraded all HTML email templates in [mailer.js](./backend/utils/mailer.js) (for both user receipts/updates and admin alert notifications) to valid HTML5 mobile-responsive templates with `viewport` meta tags, `@media (max-width: 600px)` stacked summary tables, fluid `max-width: 600px` containers, and word-break wrapping.

### Planned Next Phases

- [ ] **Remaining Domain Tables**: `instruments`, `applications`, `inspections`, `certificates`, `uploaded_documents`, `notifications`.
- [ ] **Officer, GATC &amp; Controller Domain Workflows**: Connect `/dashboard/officer`, `/dashboard/gatc`, `/dashboard/controller`, and Admin "Coming soon" modules to live verification/inspection CRUD APIs.
- [ ] **Document Upload &amp; Live QR Certificate Verification**: Connect PDF/certificate generation and `/info/verify` queries to PostgreSQL `certificates`.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TanStack Start, TanStack Router, TanStack Query, React Hook Form, Zod v4, Tailwind CSS v4, Lucide Icons, Sonner |
| **Backend** | Node.js (CommonJS), Express 5, `pg` (PostgreSQL Pool), `bcryptjs`, `jsonwebtoken`, `nodemailer` (pooled SMTP), `zod`, `helmet`, `express-rate-limit`, `cors`, `dotenv` |
| **Database** | PostgreSQL 18 (`maanaksetu`), pgAdmin 4 |
| **Tooling &amp; Testing** | Vite 8, Nitro, Vitest, Supertest, Testing Library, ESLint, Prettier |

---

## Project Structure

```text
Project/
├── backend/
│   ├── app.js                         # Express 5 app factory (helmet, rate limiters, /health, routes)
│   ├── config/
│   │   └── db.js                      # PostgreSQL Pool, connectivity check & fresh DB auto-create
│   ├── controllers/
│   │   ├── adminController.js         # Admin overview, users, businesses, test centres, grievances, reports, audit, notices
│   │   ├── authController.js          # OTP send/verify, register, login, change-password, forgot-password, getMe
│   │   ├── contactController.js       # Contact persistence, listing & non-blocking branded mail dispatch
│   │   ├── grievanceController.js     # Grievance OTP/submission, rate limiting, listing & mail dispatch
│   │   └── noticeController.js        # Public GET /api/notices (published only)
│   ├── middleware/
│   │   └── authMiddleware.js          # Bearer JWT requireAuth, requireRole & optionalAuth middleware
│   ├── routes/
│   │   ├── adminRoutes.js             # /api/admin/* routes (ADMIN only)
│   │   ├── authRoutes.js              # /api/auth/* routes
│   │   ├── contactRoutes.js           # /api/contact routes
│   │   ├── grievanceRoutes.js         # /api/grievances/* routes
│   │   └── noticeRoutes.js            # /api/notices public routes
│   ├── scripts/
│   │   ├── seed-admin.js              # Idempotent primary ADMIN bootstrap from .env
│   │   └── seed-demo.js               # Optional clearly-marked [DEMO] data seeder
│   ├── services/
│   │   ├── adminOperationsService.js  # Admin overview analytics, test centres, grievances, CSV exports, audit logs & notices
│   │   └── adminUsersService.js       # Admin user/staff management, password resets & last-admin guards
│   ├── sql/
│   │   ├── add_user_role_name.sql     # Migration: users.role_name column + sync trigger
│   │   ├── admin_schema.sql           # Admin DDL (CONTROLLER role, staff_profiles, test_centres, immutable audit_logs, grievance_updates, notices, contact_replies)
│   │   ├── contact_messages.sql       # Contact submissions DDL
│   │   ├── core_schema.sql            # Core DDL (roles, users, businesses, triggers & seed roles)
│   │   ├── grievances.sql             # Grievances DDL (status, verification_method, indexes)
│   │   └── otp_verifications.sql      # Email OTP verifications DDL (REGISTER, RESET_PASSWORD, GRIEVANCE)
│   ├── tests/
│   │   └── admin.test.mjs             # Vitest + Supertest suite (12 tests: RBAC, validation, transitions, replies, immutable audit logs, responsive emails)
│   ├── utils/
│   │   ├── adminTables.js             # Idempotent admin schema startup setup
│   │   ├── audit.js                   # Transactional writeAudit() helper & IP extractor
│   │   ├── contactTable.js            # Idempotent contact_messages table setup
│   │   ├── coreTables.js              # Idempotent roles, users & businesses startup setup
│   │   ├── grievanceTable.js          # Idempotent grievances table setup
│   │   ├── mailer.js                  # Pooled Nodemailer SMTP, startup warmup & responsive HTML email templates
│   │   ├── otpService.js              # Shared OTP issue, bcrypt verify & FOR UPDATE token consumption
│   │   ├── otpTable.js                # Idempotent otp_verifications table setup
│   │   └── supportRecords.js          # Shared pagination, ILIKE escaping & role-scoped contact/grievance queries
│   ├── validators/
│   │   ├── adminValidator.js          # Zod schemas for admin mutations & queries
│   │   ├── authValidator.js           # Zod schemas for OTP, register, login, profile & change-password
│   │   ├── contactValidator.js        # Zod schema for contact form
│   │   └── grievanceValidator.js      # Zod schema for grievance form
│   ├── .env.example                   # Environment template (DB, JWT, CORS, SMTP, ADMIN_*)
│   ├── package.json
│   ├── vitest.config.mjs              # Backend Vitest config
│   └── server.js                      # Server startup, DB table initialization & app listen (port 5000)
│
└── frontend/
    ├── public/
    │   ├── images/                    # Ministry emblem, MaanakSetu logos, backdrops & sidebar India Gate wireframe artwork
    │   └── videos/                    # Hero background video clips & posters
    ├── src/
    │   ├── components/                # Common, Layout, Admin Dashboard suite (components/admin/*), sections & UI primitives
    │   ├── i18n/                      # SiteProvider, useSite hook, English & Hindi dictionaries
    │   ├── lib/                       # Shared API client (api.js), password rules, utilities
    │   ├── routes/                    # File-based TanStack routes (/, /login, /register, /forgot-password, /admin/*, /info/$page, /dashboard/$role)
    │   ├── services/                  # Auth, admin, notices, contact, grievance & certificate service wrappers
    │   └── test/                      # Vitest + Testing Library suite (admin.test.jsx & header.test.jsx: 10 tests)
    ├── package.json
    ├── README.md
    └── vite.config.js
```

---

## PostgreSQL Database Schema

Active tables inside database **`maanaksetu`**:

| Table | Purpose | Key Columns &amp; Constraints |
| :--- | :--- | :--- |
| `roles` | Portal role lookup | `id` (PK), `role_name` (`BUSINESS`, `OFFICER`, `GATC`, `ADMIN`, `CONTROLLER`) |
| `users` | Registered accounts &amp; auth | `id` (PK), `role_id` (FK), `role_name` (trigger-synced), `full_name`, `email`, `mobile`, `password_hash`, `must_change_password`, `avatar_url`, `admin_settings` (JSONB), `last_login_at`, `created_by`, `account_status` |
| `businesses` | Business profiles linked to `BUSINESS` users | `id` (PK), `user_id` (FK &rarr; `users.id`), `business_name`, `business_type`, `registration_number`, `address`, `state`, `district`, `pincode` |
| `staff_profiles` | Staff metadata for officials &amp; GATC leads | `id` (PK), `user_id` (`UNIQUE` FK), `employee_id` (`UNIQUE`), `designation`, `department`, `state`, `district`, `test_centre_id` (FK) |
| `test_centres` | Government Approved Test Centres (GATC) | `id` (PK), `name`, `licence_number` (`UNIQUE`), `state`, `district`, `address`, `contact_email`, `contact_mobile`, `status` (`ACTIVE`/`INACTIVE`) |
| `otp_verifications` | Email OTP lifecycle tracking | `id` (PK), `email`, `purpose` (`REGISTER` / `RESET_PASSWORD` / `GRIEVANCE`), `otp_hash`, `verification_token`, `attempts`, `max_attempts`, `expires_at`, `verified_at`, `consumed_at` |
| `contact_messages` | Contact Us enquiries &amp; mail audit | `id` (PK), `reference_code` (`MSC-2026-xxxxxx`), `user_id` (FK &rarr; `users.id`), `full_name`, `email`, `mobile`, `subject`, `message`, `user_email_sent`, `admin_email_sent` |
| `contact_replies` | Admin email replies to Contact enquiries | `id` (PK), `contact_message_id` (FK &rarr; `contact_messages.id`), `subject`, `reply_message`, `recipient_email`, `email_sent`, `sent_by` (FK), `created_at` |
| `grievances` | Public &amp; user grievance submissions | `id` (PK), `reference_code` (`GRV-2026-xxxxxx`), `user_id` (FK &rarr; `users.id`), `full_name`, `email`, `mobile`, `certificate_id`, `category`, `message`, `status`, `verification_method` |
| `grievance_updates` | Grievance status transition history | `id` (PK), `grievance_id` (FK &rarr; `grievances.id`), `old_status`, `new_status`, `remarks`, `updated_by` (FK), `created_at` |
| `audit_logs` | Immutable admin &amp; security audit trail | `id` (PK), `actor_user_id` (FK), `actor_role`, `action`, `entity_type`, `entity_id`, `metadata` (JSONB), `ip_address`, `created_at` (trigger blocks `UPDATE`/`DELETE`) |
| `notices` | Official portal notices &amp; circulars | `id` (PK), `title`, `body`, `category`, `is_published`, `published_at`, `created_by` (FK), `created_at`, `updated_at` |

---

## API Reference

Base URL: `http://localhost:5000`

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Live PostgreSQL liveness check (`SELECT 1`) |
| `GET` | `/api/notices` | Public | Published portal notices (`is_published = TRUE`, paginated + category/year/search filters) |
| `PATCH` | `/api/auth/profile` | Bearer JWT | Updates authenticated profile fields, avatar photo data URL (`avatar_url`), and Admin settings (`admin_settings`) |
| `POST` | `/api/auth/change-password` | Bearer JWT | Verifies current password, updates password hash, clears `mustChangePassword` |
| `GET` | `/api/admin/*` | Bearer JWT (`ADMIN`) | Overview metrics/charts, Users CRUD/status/reset, Businesses creation &amp; filters, Test Centres CRUD, Grievance transitions, Contact detail &amp; email replies (`POST /contact-messages/:id/reply`), Reports &amp; CSV exports, Immutable Audit Logs, Notices CRUD |
| `POST` | `/api/auth/send-email-otp` | Public | Sends a 6-digit Email OTP (`45s` cooldown, `10m` expiry, blocks existing emails) |
| `POST` | `/api/auth/verify-email-otp` | Public | Verifies the 6-digit OTP and returns a single-use `verificationToken` |
| `POST` | `/api/auth/register` | Public | Validates OTP token, creates `users` (`email_verified = TRUE`) + `businesses` atomically |
| `POST` | `/api/auth/login` | Public | Authenticates via email or 10-digit mobile, resolves PostgreSQL role, returns JWT |
| `POST` | `/api/auth/forgot-password/send-otp` | Public | Verifies registered email exists and sends a 6-digit `RESET_PASSWORD` OTP |
| `POST` | `/api/auth/forgot-password/reset` | Public | Verifies `RESET_PASSWORD` OTP, updates `users.password_hash` &amp; `updated_at` in PostgreSQL, emails confirmation |
| `GET` | `/api/auth/me` | Bearer JWT | Returns authenticated user profile &amp; business details |
| `POST` | `/api/contact` | Public / Optional JWT | Saves enquiry (`MSC-2026-xxxxxx`), links user if matched, emails confirmation + portal notification |
| `GET` | `/api/contact` | Bearer JWT | Paginated (`?page=&amp;limit=&amp;search=`) contact list (`ADMIN`/`OFFICER` see all; others see their own) |
| `POST` | `/api/grievances/send-otp` | Public / Optional JWT | Sends a 6-digit `GRIEVANCE` Email OTP (`45s` cooldown, `10m` expiry) for guest submissions |
| `POST` | `/api/grievances/verify-otp` | Public / Optional JWT | Verifies the 6-digit `GRIEVANCE` OTP and returns a single-use `verificationToken` |
| `POST` | `/api/grievances` | Public / Optional JWT | Rate-limited (`60s` cooldown, `5/hr`), enforces guest OTP or verified account, saves `GRV-2026-xxxxxx` |
| `GET` | `/api/grievances` | Bearer JWT | Paginated (`?page=&amp;limit=&amp;search=&amp;status=`) grievances (`ADMIN`/`OFFICER` see all; others see their own) |

---

## Local Setup &amp; Running

### Prerequisites

- **Node.js** (v20+ recommended) &amp; **npm**
- **PostgreSQL 18** running locally (backend automatically creates database `maanaksetu` if permitted and initializes all 12 tables, triggers, indexes, and default roles on startup; standalone DDL scripts are also in [backend/sql/](./backend/sql/))
- Gmail account with **2-Step Verification** &amp; a 16-character **Google App Password** (or any SMTP relay) for live email delivery

### 1. Configure Backend Environment

Copy [backend/.env.example](./backend/.env.example) to `backend/.env` and fill in your private PostgreSQL, JWT, and SMTP values:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=maanaksetu
DB_USER=postgres
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_random_jwt_secret
CORS_ORIGIN=http://localhost:8080

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_sender_gmail@gmail.com
SMTP_PASS=your_16_char_gmail_app_password
SMTP_FROM="MaanakSetu Portal <your_sender_gmail@gmail.com>"

ADMIN_EMAIL=admin@maanaksetu.example
ADMIN_PASSWORD=ReplaceWithStrongAdminPassword123!
ADMIN_NAME=MaanakSetu Administrator
ADMIN_MOBILE=9000000001
```

### 2. Install Dependencies, Seed Database &amp; Start Servers

Open **two terminals** (one for backend, one for frontend):

**Terminal 1 — Backend (`http://localhost:5000`):**
```powershell
cd backend
npm install
npm run seed:admin
npm run seed:demo    # Optional: creates clearly marked [DEMO] records for testing
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:8080`):**
```powershell
cd frontend
npm install
npm run dev
```

---

## Verification &amp; Quality Checks

Run backend Vitest + Supertest integration tests (against an isolated disposable database `maanaksetu_test_suite`), plus frontend linting, Vitest unit tests, and production SSR/client build ([vite.config.js](./frontend/vite.config.js) automatically keeps `routeTree.gen.js` free of TypeScript syntax):

```powershell
# Backend tests (requires local PostgreSQL running)
cd backend
npm test

# Frontend lint, tests & production build
cd ../frontend
npm run lint
npm test
npm run build
```

