# Routes

TanStack Start uses **file-based routing**. Every `.jsx` file in this directory
defines a route. Do **not** create `src/pages/`, `src/routes/_app/index.jsx`, or
`app/layout.jsx` — those are Next.js / Remix conventions. The only root layout
is `src/routes/__root.jsx`.

## Conventions

| File                     | URL                                                     |
| ------------------------ | ------------------------------------------------------- |
| `index.jsx`              | `/`                                                     |
| `about.jsx`              | `/about`                                                |
| `users/index.jsx`        | `/users`                                                |
| `users/$id.jsx`          | `/users/:id` (dynamic — bare `$`, no curly braces)      |
| `posts/{-$category}.jsx` | `/posts/:category?` (optional segment)                  |
| `files/$.jsx`            | `/files/*` (splat — read via `_splat` param, never `*`) |
| `_layout.jsx`            | layout route (renders children via `<Outlet />`)        |
| `__root.jsx`             | app shell — wraps every page; preserve `<Outlet />`     |

`routeTree.gen.js` is auto-generated. Don't edit it by hand.

## APIs Built & Used (Simple Guide)

All frontend API requests go through `postJson(path, body)` in `src/lib/api.js`, which sends `POST` requests to `VITE_API_URL` (default: `http://localhost:5000`).

### Backend APIs (`backend/`, port `5000`)

1. **`GET /`** (`backend/server.js`)
   - **What it does:** Simple health check that returns `"MaanakSetu Backend is Running!"`.
   - **Used in frontend?** No (for checking if the backend server is up).

2. **`POST /api/auth/send-email-otp`** (`backend/routes/authRoutes.js` -> `sendEmailOtp`)
   - **What it does:** Checks that the email is not already registered, enforces a 45-second cooldown, saves a 6-digit OTP (valid for 10 minutes) in PostgreSQL (`otp_verifications`), and sends the OTP email in the background.

3. **`POST /api/auth/verify-email-otp`** (`backend/routes/authRoutes.js` -> `verifyEmailOtp`)
   - **What it does:** Checks the 6-digit OTP entered by the user against the stored hash and returns a `verificationToken` so registration can complete.

4. **`POST /api/auth/register`** (`backend/routes/authRoutes.js` -> `registerBusiness`)
   - **What it does:** Validates `emailVerificationToken`, checks for duplicate email/mobile/GST, hashes the password, creates rows in `users` (`BUSINESS` role) and `businesses`, and returns a reference ID (`MSB-2026-XXXXXX`).

5. **`POST /api/auth/login`** (`backend/routes/authRoutes.js` -> `loginUser`)
   - **What it does:** Checks email or mobile (`identifier`) and password, makes sure the account is not `SUSPENDED`, and returns a signed JWT `token` + `user` details.

6. **`GET /api/auth/me`** (`backend/routes/authRoutes.js` -> `requireAuth` + `getMe`)
   - **What it does:** Protected route that verifies the `Bearer <token>` header and returns the logged-in user and business profile from PostgreSQL.
   - **Used in frontend?** Not yet (ready in backend for profile/dashboard fetches).

7. **`POST /api/contact`** (`backend/routes/contactRoutes.js` -> `submitContact`)
   - **What it does:** Validates contact form fields, saves the message in PostgreSQL (`contact_messages`) with a reference ID (`MSC-2026-XXXXXX`), and sends confirmation/admin emails in the background.

8. **`POST /api/auth/forgot-password/send-otp`** (`backend/routes/authRoutes.js` -> `sendForgotPasswordOtp`)
   - **What it does:** Checks that the email exists in `users` (and is not `SUSPENDED`), enforces a 45-second cooldown, saves a 6-digit `RESET_PASSWORD` OTP (valid for 10 minutes) in `otp_verifications`, and sends the OTP email in the background. It does **not** change the password yet.

9. **`POST /api/auth/forgot-password/reset`** (`backend/routes/authRoutes.js` -> `resetPasswordWithOtp`)
   - **What it does:** Verifies the 6-digit `RESET_PASSWORD` OTP first, hashes `newPassword` with `bcryptjs`, and inside one PostgreSQL transaction marks the OTP consumed (`consumed_at = NOW()`) and updates `users.password_hash` and `users.updated_at`. Then it sends a confirmation greeting email in the background.

### Frontend API Calls (`frontend/src/`)

1. **`POST /api/auth/send-email-otp`**
   - **Function:** `sendEmailOtp()` in `src/services/auth.js`
   - **Used in:** `src/routes/register.jsx`
   - **What it does:** Sends or resends the 6-digit verification OTP to the user's email during signup.

2. `POST /api/auth/verify-email-otp`
   - Function: `verifyEmailOtp()` in `src/services/auth.js`
   - Used in:`src/routes/register.jsx`
   - What it does: Checks the typed OTP and stores the returned verification token in the form state.

3. **`POST /api/auth/register`**
   - **Function:** `registerBusiness()` in `src/services/auth.js`
   - **Used in:** `src/routes/register.jsx`
   - **What it does:** Submits the 3-step registration form + email verification token to create the business account.

4. **`POST /api/auth/login`**
   - **Function:** `login()` in `src/services/auth.js`
   - **Used in:** `src/routes/login.jsx`
   - **What it does:** Logs the user in, saves `maanaksetu-token` and `maanaksetu-user` in `localStorage`, and navigates to `/dashboard/$role`.

5. **`POST /api/contact`**
   - **Function:** `submitContactMessage()` in `src/services/contact.js`
   - **Used in:** `src/components/sections/ContactPage.jsx` (rendered at `/contact`)
   - **What it does:** Saves the visitor's contact message and shows the returned reference number.

6. **`POST /api/auth/forgot-password/send-otp`**
   - **Function:** `sendForgotPasswordOtp()` in `src/services/auth.js`
   - **Used in:** `src/routes/forgot-password.jsx`
   - **What it does:** Sends or resends the 6-digit password reset OTP after the user enters their registered email and new password.

7. **`POST /api/auth/forgot-password/reset`**
   - **Function:** `resetPasswordWithOtp()` in `src/services/auth.js`
   - **Used in:** `src/routes/forgot-password.jsx`
   - **What it does:** Verifies the 6-digit email OTP, saves the new password in PostgreSQL (`users.password_hash`), and triggers the sparkling green greeting popup.

### Note on Dashboard & Mock Services (No Backend API Called Yet)

- **Dashboard (`src/routes/dashboard.$role.jsx`):** Reads the logged-in user from `localStorage` via `getStoredAuth()` instead of calling `GET /api/auth/me`.
- **Certificate Verification (`src/services/certificates.js`):** `verifyCertificate(id)` currently reads local mock data (`@/data/mock`) instead of a backend API.
