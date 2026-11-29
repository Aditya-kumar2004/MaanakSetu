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
| **OFFICER (LMO)** | Created by Administrator | Review assigned applications, schedule inspections, record inspection results, approve or reject verifications |
| **GATC** | Created by Administrator | Manage testing requests, perform laboratory calibration/testing, upload calibration &amp; test reports |
| **ADMIN** | System Administrator | Provision Officer &amp; GATC accounts, manage users/roles, publish notices, monitor portal activity |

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
- [x] **Unified Role-Based Login (`/login`) &amp; Forgot Password Reset (`/forgot-password`)**
  - Single login form accepting Email or 10-digit Mobile + Password + Captcha; backend auto-resolves the user's role from PostgreSQL (`users` joined with `roles`), returns a signed JWT, and routes to `/dashboard/$role`.
  - Built `/forgot-password` flow: users enter registered email, new password, and confirm password (with live 5-rule checklist), receive a 6-digit `RESET_PASSWORD` OTP via email, and upon OTP verification `resetPasswordWithOtp` updates `users.password_hash` &amp; `updated_at` inside a PostgreSQL transaction before showing a sparkling green confirmation greeting modal and emailing a confirmation notice.
- [x] **PostgreSQL Role Sync Trigger**
  - Added `users.role_name` kept synchronized with `roles(id)` automatically via `sync_user_role_name()` and `trg_users_sync_role_name` ([add_user_role_name.sql](./backend/sql/add_user_role_name.sql)).
- [x] **Contact Us Workflow &amp; Branded SMTP Mailer (`/contact`)**
  - Connected `/contact` to `POST /api/contact`, logging enquiries (`MSC-2026-xxxxxx`) in `contact_messages` and dispatching two branded HTML emails asynchronously via a pooled, startup-warmed `nodemailer` transport ([mailer.js](./backend/utils/mailer.js)) with inline `cid:` Ministry &amp; MaanakSetu logo artwork:
    1. A thank-you &amp; enquiry confirmation email to the **user's email**.
    2. A full support notification to **`SMTP_USER`** with `replyTo` set to the sender.

### Planned Next Phases

- [ ] **Remaining Domain Tables**: `instruments`, `applications`, `inspections`, `test_centres`, `certificates`, `uploaded_documents`, `notifications`, and `audit_logs`.
- [ ] **Role-Specific Dashboards (`BUSINESS`, `OFFICER`, `GATC`, `ADMIN`)**: Replace starter dashboard views in [dashboard.$role.jsx](./frontend/src/routes/dashboard.$role.jsx) with live CRUD APIs and role-guarded backend routes.
- [ ] **Document Upload &amp; Live QR Certificate Verification**: Connect PDF/certificate generation and `/info/verify` queries to PostgreSQL `certificates`.
- [ ] **Admin Provisioning &amp; Expiry Alerts**: Admin portal to onboard LMO/GATC users and scheduled renewal reminder notifications.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TanStack Start, TanStack Router, TanStack Query, React Hook Form, Zod v4, Tailwind CSS v4, Lucide Icons, Sonner |
| **Backend** | Node.js (CommonJS), Express 5, `pg` (PostgreSQL Pool), `bcryptjs`, `jsonwebtoken`, `nodemailer` (pooled SMTP), `zod`, `cors`, `dotenv` |
| **Database** | PostgreSQL 18 (`maanaksetu`), pgAdmin 4 |
| **Tooling &amp; Testing** | Vite 8, Nitro, Vitest, Testing Library, ESLint, Prettier |

---

## Project Structure

```text
Project/
├── backend/
│   ├── config/
│   │   └── db.js                      # PostgreSQL Pool & connectivity check
│   ├── controllers/
│   │   ├── authController.js          # OTP send/verify, business register, login, forgot-password reset, getMe
│   │   └── contactController.js       # Contact persistence & non-blocking branded mail dispatch
│   ├── middleware/
│   │   └── authMiddleware.js          # Bearer JWT verification middleware
│   ├── routes/
│   │   ├── authRoutes.js              # /api/auth/* routes
│   │   └── contactRoutes.js           # /api/contact route
│   ├── sql/
│   │   ├── add_user_role_name.sql     # users.role_name column + BEFORE INSERT/UPDATE sync trigger
│   │   ├── contact_messages.sql       # Contact submissions DDL
│   │   └── otp_verifications.sql      # Email OTP verifications DDL
│   ├── utils/
│   │   ├── contactTable.js            # Idempotent contact_messages table setup
│   │   ├── mailer.js                  # Pooled Nodemailer SMTP, startup warmup & branded HTML templates
│   │   └── otpTable.js                # Idempotent otp_verifications table setup
│   ├── validators/
│   │   ├── authValidator.js           # Zod schemas for OTP, register & login
│   │   └── contactValidator.js        # Zod schema for contact form
│   ├── .env.example                   # Environment template (DB, JWT, CORS, SMTP)
│   ├── package.json
│   └── server.js                      # Express app entry point (port 5000)
│
└── frontend/
    ├── public/
    │   ├── images/                    # Ministry + MaanakSetu lockup, register backdrop, illustrations
    │   └── videos/                    # Hero background video clips & posters
    ├── src/
    │   ├── components/                # Layout (Header, UtilityBar, Footer), sections & UI primitives
    │   ├── i18n/                      # SiteProvider, useSite hook, English & Hindi dictionaries
    │   ├── lib/                       # Shared API client (api.js), password rules, utilities
    │   ├── routes/                    # File-based TanStack routes (/, /login, /register, /forgot-password, /contact, /info/$page, /dashboard/$role)
    │   ├── services/                  # Auth, contact & certificate service wrappers
    │   └── test/                      # Vitest test suite
    ├── package.json
    ├── README.md
    └── vite.config.js
```

---

## PostgreSQL Database Schema

Active tables inside database **`maanaksetu`**:

| Table | Purpose | Key Columns &amp; Constraints |
| :--- | :--- | :--- |
| `roles` | Portal role lookup | `id` (PK), `role_name` (`BUSINESS`, `OFFICER`, `GATC`, `ADMIN`) |
| `users` | Registered accounts &amp; auth | `id` (PK), `role_id` (FK &rarr; `roles.id`), `role_name` (trigger-synced), `full_name`, `email`, `mobile`, `password_hash`, `email_verified`, `mobile_verified`, `account_status` |
| `businesses` | Business profiles linked to `BUSINESS` users | `id` (PK), `user_id` (FK &rarr; `users.id`), `business_name`, `business_type`, `registration_number`, `address`, `state`, `district`, `pincode` |
| `otp_verifications` | Email OTP lifecycle tracking | `id` (PK), `email`, `purpose` (`REGISTER` / `RESET_PASSWORD`), `otp_hash`, `verification_token`, `attempts`, `max_attempts`, `expires_at`, `verified_at`, `consumed_at` |
| `contact_messages` | Contact Us enquiries &amp; mail audit | `id` (PK), `reference_code` (`MSC-2026-xxxxxx`), `full_name`, `email`, `mobile`, `subject`, `message`, `user_email_sent`, `admin_email_sent` |

---

## API Reference

Base URL: `http://localhost:5000`

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Backend health check |
| `POST` | `/api/auth/send-email-otp` | Public | Sends a 6-digit Email OTP (`45s` cooldown, `10m` expiry, blocks existing emails) |
| `POST` | `/api/auth/verify-email-otp` | Public | Verifies the 6-digit OTP and returns a single-use `verificationToken` |
| `POST` | `/api/auth/register` | Public | Validates OTP token, creates `users` (`email_verified = TRUE`) + `businesses` atomically |
| `POST` | `/api/auth/login` | Public | Authenticates via email or 10-digit mobile, resolves PostgreSQL role, returns JWT |
| `POST` | `/api/auth/forgot-password/send-otp` | Public | Verifies registered email exists and sends a 6-digit `RESET_PASSWORD` OTP |
| `POST` | `/api/auth/forgot-password/reset` | Public | Verifies `RESET_PASSWORD` OTP, updates `users.password_hash` &amp; `updated_at` in PostgreSQL, emails confirmation |
| `GET` | `/api/auth/me` | Bearer JWT | Returns authenticated user profile &amp; business details |
| `POST` | `/api/contact` | Public | Saves enquiry (`MSC-2026-xxxxxx`) and emails user confirmation + portal notification |

---

## Local Setup &amp; Running

### Prerequisites

- **Node.js** (v20+ recommended) &amp; **npm**
- **PostgreSQL 18** running locally with database `maanaksetu` (tables `roles`, `users`, `businesses` initialized)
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
```

### 2. Install Dependencies &amp; Start Servers

Open **two terminals** (one for backend, one for frontend — avoid running duplicate Vite instances concurrently):

**Terminal 1 — Backend (`http://localhost:5000`):**
```powershell
cd backend
npm install
nodemon server.js
```

**Terminal 2 — Frontend (`http://localhost:8080`):**
```powershell
cd frontend
npm install
npm run dev
```

---

## Verification &amp; Quality Checks

Run frontend formatting, linting, production SSR/client build, and Vitest unit tests from the `frontend/` directory (stop `npm run dev` before running `npm run build` on Windows to avoid `routeTree.gen.js` file-lock races):


cd frontend
npm run dev
npm run lint
npm run build
npm test

