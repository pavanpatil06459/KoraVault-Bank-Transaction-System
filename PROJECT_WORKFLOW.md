# KoraVault Bank - Complete Project Workflow

This document explains the complete KoraVault project: architecture, frontend pages, backend APIs, database models, authentication, banking workflows, security, testing, and current implementation notes.

## 1. Project Overview

KoraVault is a full-stack banking application.

The project contains:

- A React frontend
- An Express/Node.js backend
- MongoDB database
- JWT authentication
- Refresh-token rotation
- Account management
- Deposits and withdrawals
- Transfers
- Transaction reversal
- Immutable ledger history
- Email notifications
- Mobile OTP password recovery
- Profile photo upload
- Dark/light glassmorphism UI

## 2. Technology Stack

### Frontend

- React 19
- React Router
- Axios
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React
- Vite

### Backend

- Node.js
- Express
- Mongoose/MongoDB
- JWT
- bcrypt
- Nodemailer/Gmail OAuth2
- Twilio SMS
- Multer
- AWS SDK S3-compatible storage
- Helmet
- CORS
- express-rate-limit
- Pino structured logging
- MongoDB Memory Server for tests

## 3. Project Structure

```text
Bank Transaction System/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── services/
├── Frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
├── test/
├── uploads/
├── .github/workflows/
└── package.json
```

## 4. Runtime URLs

Development frontend:

```text
http://localhost:5173
```

Development backend:

```text
http://localhost:3000
```

The frontend Vite server proxies `/api` requests to the backend.

## 5. Backend Startup

`src/server.js`:

1. Loads `src/.env`.
2. Configures DNS for MongoDB Atlas.
3. Imports the Express app.
4. Connects to MongoDB.
5. Starts the server on port `3000`.

The backend may be started with:

```bash
npm run dev
```

or:

```bash
npm start
```

## 6. Express Application

`src/app.js` configures:

- JSON request parsing
- Cookie parsing
- CORS
- Helmet security headers
- Structured request logging
- Global rate limiting
- CSRF protection
- Static profile-photo serving
- Health/readiness endpoints
- Route mounting
- Centralized error handling

Mounted route groups:

```text
/api/auth
/api/accounts
/api/transactions
/api/payments
```

## 7. Authentication Architecture

The backend uses two token types:

### Access Token

- JWT
- Stored by the frontend in local/session storage
- Sent in:

```http
Authorization: Bearer <token>
```

- Expires after 15 minutes

### Refresh Token

- Random secure string
- Stored as a SHA-256 hash in MongoDB
- Stored in an HTTP-only cookie
- Expires after 7 days
- Rotated after use
- Revoked during logout

The frontend Axios interceptor:

1. Adds the access token to API requests.
2. On `401`, calls `/api/auth/refresh`.
3. Saves the new access token.
4. Replays the original request.
5. Redirects to login when refresh fails.

## 8. Authentication APIs

### Register

```http
POST /api/auth/register
```

Request:

```json
{
  "name": "Pawan Patil",
  "email": "user@example.com",
  "mobileNumber": "+919876543210",
  "password": "Password123!"
}
```

Behavior:

1. Validates required fields.
2. Checks email/mobile uniqueness.
3. Normalizes the mobile number.
4. Creates the user.
5. Hashes the password with bcrypt.
6. Sends a registration email.
7. Returns the user without creating a login session.

The frontend redirects the user to login after registration.

### Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

Behavior:

1. Finds the user.
2. Loads the password hash.
3. Compares the password with bcrypt.
4. Creates access and refresh tokens.
5. Sets secure cookies.
6. Returns the user and access token.

Email verification is no longer required for login.

### Refresh

```http
POST /api/auth/refresh
```

Uses the HTTP-only refresh-token cookie.

The old refresh token is revoked and a new one is issued.

### Logout

```http
POST /api/auth/logout
```

Revokes the refresh token and clears authentication cookies.

## 9. User Model

The user model stores:

```text
email
name
mobileNumber
dateOfBirth
profilePhoto
emailVerified
password
passwordResetTokenHash
passwordResetExpires
passwordResetOtpHash
passwordResetOtpExpires
emailVerificationTokenHash
emailVerificationExpires
systemUser
createdAt
updatedAt
```

Important fields:

- `password` is hidden and bcrypt-hashed.
- `mobileNumber` is unique and normalized.
- `emailVerified` exists for legacy/optional verification logic.
- OTP/reset fields are hidden from normal queries.

## 10. Profile APIs

### Get Profile

```http
GET /api/auth/profile
```

Authentication required.

### Update Profile

```http
PATCH /api/auth/profile
```

Supports:

- Name
- Date of birth
- Mobile number

Mobile number updates:

- Normalize to E.164-style format.
- Check uniqueness.
- Update the stored number.

### Upload Profile Photo

```http
POST /api/auth/profile/photo
```

Multipart field:

```text
photo
```

Rules:

- JPG, PNG, WEBP, or GIF
- Maximum 5 MB
- Stored locally or in S3-compatible storage

The frontend displays the stored image URL.

## 11. Password Recovery

The system supports two recovery methods.

### Email Recovery

```http
POST /api/auth/forgot-password
```

Request:

```json
{
  "email": "user@example.com"
}
```

Behavior:

1. Finds the user.
2. Creates a random reset token.
3. Stores a SHA-256 hash.
4. Sends a reset link.
5. Link expires in 30 minutes.

### Mobile OTP Recovery

Step 1:

```http
POST /api/auth/forgot-password/mobile
```

Request:

```json
{
  "email": "user@example.com"
}
```

The backend uses the mobile number already stored for that user.

It:

1. Finds the user by email.
2. Reads the registered mobile number.
3. Generates a six-digit OTP.
4. Stores a SHA-256 OTP hash.
5. Sets a 10-minute expiry.
6. Sends the OTP through SMS.

Step 2:

```http
POST /api/auth/forgot-password/mobile/verify
```

Request:

```json
{
  "email": "user@example.com",
  "otp": "123456"
}
```

If valid:

- A 30-minute password reset token is created.
- The OTP is cleared.
- The frontend redirects to the reset-password page.

### Reset Password

```http
POST /api/auth/reset-password/:token
```

Request:

```json
{
  "password": "NewPassword123!"
}
```

The password must contain at least 8 characters.

## 12. SMS Delivery

`src/services/sms.service.js` supports:

### Local Development

```env
SMS_PROVIDER=local
```

The OTP is logged in the backend terminal.

### Twilio

```env
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
```

The Twilio SDK sends the OTP to the registered mobile number.

## 13. Account APIs

### Create Account

```http
POST /api/accounts/
```

Authentication required.

Creates:

```json
{
  "status": "ACTIVE",
  "currency": "INR"
}
```

### List Accounts

```http
GET /api/accounts/
```

Returns all accounts belonging to the authenticated user, with calculated balances.

### Account Details

```http
GET /api/accounts/:accountId
```

Returns:

- Account details
- Calculated balance
- Ten most recent related transactions

### Account Balance

```http
GET /api/accounts/:accountId/balance
```

### Deactivate Account

```http
POST /api/accounts/:accountId/deactivate
```

Changes:

```text
ACTIVE -> FROZEN
```

### Reactivate Account

```http
POST /api/accounts/:accountId/reactivate
```

Changes:

```text
FROZEN -> ACTIVE
```

Closed accounts cannot be reactivated.

### Close/Delete Account

```http
DELETE /api/accounts/:accountId
```

The account is not physically deleted.

It is changed to:

```text
CLOSED
```

The account can only be closed when its balance is zero.

This preserves financial history.

## 14. Deposits

```http
POST /api/accounts/:accountId/deposit
```

Request:

```json
{
  "ammount": 100,
  "idempotencyKey": "deposit-001"
}
```

Flow:

1. Validate amount and idempotency key.
2. Verify account ownership.
3. Verify account is active.
4. Check for existing idempotency key.
5. Start MongoDB session.
6. Create `DEPOSIT` transaction.
7. Create `CREDIT` ledger entry.
8. Mark transaction completed.
9. Commit atomically.
10. Send deposit email.

This direct deposit endpoint is internal/demo funding.

For real production deposits, use the signed payment webhook.

## 15. Withdrawals

```http
POST /api/accounts/:accountId/withdraw
```

Request:

```json
{
  "ammount": 25,
  "idempotencyKey": "withdraw-001"
}
```

Flow:

1. Validate amount and idempotency key.
2. Verify ownership and active status.
3. Calculate balance.
4. Reject insufficient balance.
5. Start MongoDB session.
6. Create `WITHDRAWAL` transaction.
7. Create `DEBIT` ledger entry.
8. Mark transaction completed.
9. Commit atomically.

## 16. Transfers

```http
POST /api/transactions/
```

Request:

```json
{
  "fromAccount": "ObjectId",
  "toAccount": "ObjectId",
  "ammount": 25,
  "idempotencyKey": "transfer-001"
}
```

Flow:

1. Validate required fields.
2. Ensure positive amount.
3. Ensure source and destination differ.
4. Check idempotency key.
5. Load source/destination accounts.
6. Verify source ownership.
7. Ensure both accounts are active.
8. Ensure currencies match.
9. Calculate source balance.
10. Reject insufficient balance.
11. Start MongoDB session.
12. Create `PENDING` transfer.
13. Create source `DEBIT`.
14. Create destination `CREDIT`.
15. Mark transfer `COMPLETED`.
16. Commit atomically.
17. Send transfer email.

If any operation fails, MongoDB rolls back all changes.

## 17. Transaction Reversal

```http
POST /api/transactions/:transactionId/reverse
```

Only completed transfers can be reversed.

Flow:

1. Find original transaction.
2. Verify it is a completed transfer.
3. Verify source-account ownership.
4. Check for existing reversal.
5. Start MongoDB session.
6. Create a `REVERSAL` transaction.
7. Debit destination account.
8. Credit source account.
9. Mark original transaction `REVERSED`.
10. Commit atomically.

The reversal is idempotent through a deterministic reversal key.

## 18. Transaction History

```http
GET /api/transactions/
```

Supports:

```text
page
limit
type
status
search
from
to
```

Example:

```text
/api/transactions/?page=1&limit=10&type=TRANSFER&status=COMPLETED
```

The response contains:

```json
{
  "transactions": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

## 19. Transaction and Ledger Models

Transaction types:

```text
TRANSFER
DEPOSIT
WITHDRAWAL
REVERSAL
```

Transaction statuses:

```text
PENDING
COMPLETED
FAILED
REVERSED
```

Ledger entries:

```text
CREDIT
DEBIT
```

Ledger entries are immutable.

Balance is calculated from:

```text
Total credits - Total debits
```

No direct balance field is stored on the account.

## 20. Payment Webhook

```http
POST /api/payments/webhook
```

The webhook verifies an HMAC signature:

```text
x-koravault-signature
```

or:

```text
x-webhook-signature
```

The signature is calculated using:

```env
PAYMENT_WEBHOOK_SECRET=
```

For a successful payment:

1. Verify signature.
2. Validate payload.
3. Check idempotency.
4. Verify account status.
5. Create `DEPOSIT` transaction.
6. Create `CREDIT` ledger entry.
7. Mark completed.
8. Commit atomically.

The webhook is provider-neutral. Provider-specific SDK/event mapping is still required for a live provider.

## 21. Account Model

Account fields:

```text
user
status
currency
createdAt
updatedAt
```

Status values:

```text
ACTIVE
FROZEN
CLOSED
```

New accounts default to:

```text
ACTIVE / INR
```

## 22. Audit Logs

Account actions are recorded:

- Account deactivated
- Account reactivated
- Account closed
- Transaction reversed

Audit-log fields:

```text
user
action
resourceType
resourceId
details
createdAt
```

## 23. Security Middleware

### Helmet

Adds security headers.

### CORS

Allows the configured frontend origin and credentials.

### Rate Limiting

- Global API limit
- Stricter authentication limit

### CSRF

Cookie-authenticated state-changing requests require:

```http
x-csrf-token
```

The frontend gets a token from:

```http
GET /api/auth/csrf-token
```

### Authentication Middleware

Accepts:

- Bearer token
- HTTP-only token cookie

It verifies the JWT and loads the user.

### Structured Logging

Pino logs request data and errors.

Sensitive fields are redacted:

- Authorization
- Cookies
- Password
- Tokens

### Centralized Errors

The error middleware handles:

- Validation errors
- Duplicate keys
- Malformed JSON
- File-size errors
- Invalid image type
- Unknown routes
- Unexpected server errors

## 24. Frontend Pages

### Login

Features:

- Email/password login
- Password visibility
- Remember me
- Forgot-password link
- Loading/error states
- Glassmorphism design
- Animated page and fields

### Register

Features:

- Name
- Email
- Mobile number
- Password
- Password visibility
- Loading/error states
- Redirect to login

### Dashboard

Features:

- Welcome message
- Account count
- Transaction count
- Total balance
- Count-up balance animation
- Transaction chart
- Staggered card animation
- Quick actions

### Accounts

Features:

- Load accounts
- Create account
- Deposit
- Withdraw
- Deactivate
- Reactivate
- Close/delete
- Account details link
- Skeleton loading
- Toast messages

### Account Details

Features:

- Account ID
- Balance
- Status
- Currency
- Ten recent transactions

### Transfer

Features:

- Source-account selection
- Destination-account ID
- Amount
- Idempotency key
- Confirmation dialog
- Loading/error/success states

### Transactions

Features:

- Search by idempotency key
- Type filter
- Status filter
- Date range
- Pagination
- Status badges
- Reverse completed transfer

### Profile

Features:

- Profile-photo upload
- Name editing
- Mobile-number editing
- Date-of-birth editing
- Email display
- Logout

### Forgot Password

Features:

- Email reset link
- Mobile OTP option
- Registered email lookup
- Animated OTP input
- OTP verification

### Reset Password

Features:

- New password input
- Minimum 8 characters
- Reset-token validation

## 25. Frontend State

### Auth Context

Stores:

- User
- Access token
- Authentication status
- Login/register/logout actions
- User update action

Session storage is selected through the "Remember me" option.

### Theme Context

Stores:

- Dark/light theme
- Theme toggle
- Animated theme transition

### Toast Context

Provides:

- Success messages
- Error messages
- Automatic toast removal

## 26. Frontend Theme

The frontend includes:

- Blue glassmorphism
- Dark navy theme
- Animated light theme
- Soft gradient backgrounds
- Floating blue orbs
- Transparent glass panels
- Cyan focus glow
- Hover lift effects
- Staggered page animations
- Reduced-motion support

The light theme uses:

- Pale blue background
- White translucent surfaces
- Slate text
- Cyan/blue accents
- Soft shadows
- Animated theme transition

## 27. Email System

The email service sends:

- Registration email
- Account-created email
- Deposit email
- Transaction email
- Password-reset email
- Legacy email-verification email

Email is sent through Gmail OAuth2.

Email failure is logged but does not rollback database operations.

## 28. Profile Photo Storage

Profile photo storage supports:

### Local Storage

```env
AWS_S3_BUCKET=
```

Files are saved to:

```text
uploads/profile/
```

### S3-Compatible Storage

Configuration:

```env
AWS_S3_BUCKET=
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_PUBLIC_URL=
```

The service uploads with an S3 `PutObjectCommand`.

## 29. Testing

Backend tests use:

- Node test runner
- Supertest
- MongoDB Memory Server

Current tests cover:

- Registration/login
- Deposit
- Transfer
- Account details
- Deactivate/reactivate
- Reversal
- Withdrawal
- Signed payment webhook
- Mobile OTP recovery

Frontend validation:

```bash
npm run lint
npm run build
```

## 30. CI/CD

GitHub Actions CI runs:

- Backend tests
- Frontend lint
- Frontend build

The workflow uses Node.js 22.

## 31. Health and Monitoring

Endpoints:

```http
GET /health
GET /ready
```

Health:

- Confirms process response

Readiness:

- Confirms MongoDB connection

Pino provides structured request logs.

## 32. Current Implementation Notes

The codebase contains legacy email-verification routes and fields, but current login no longer blocks unverified users.

Registration response text still mentions email verification even though registration no longer sends a verification link.

The direct deposit endpoint is suitable for demo/internal funding, not real external payment processing.

The signed payment webhook is provider-neutral and requires provider-specific event mapping and credentials.

Existing users created before mobile-number support may have no mobile number. They can add it through Profile.

## 33. Recommended Production Work

Before public production launch:

1. Remove or fully implement legacy verification routes.
2. Align registration response text with actual behavior.
3. Connect a real payment provider to the webhook.
4. Move profile photos to private cloud storage with signed URLs.
5. Add account reopening.
6. Add transaction reversal limits/time windows.
7. Add refresh-token revocation across all user sessions.
8. Add password-reset rate limits and attempt limits.
9. Add automated frontend component/E2E tests.
10. Add deployment monitoring and alerts.
11. Add production secret management.
12. Add database backup/restore procedures.

## 34. Complete Feature Summary

Implemented features:

- Registration and login
- JWT access tokens
- Refresh-token rotation
- Logout
- Password reset by email
- Password reset by mobile OTP
- Mobile-number registration
- Profile editing
- Profile-photo upload
- Account creation
- Account list and details
- Account balance calculation
- Deposit
- Withdrawal
- Transfer
- Transaction reversal
- Transaction history
- Pagination
- Search/filter/date range
- Account freeze/reactivate
- Account close
- Idempotency protection
- Atomic MongoDB transactions
- Immutable ledger entries
- Signed payment webhook
- Audit logs
- Email notifications
- SMS OTP delivery
- Local/S3 profile storage
- Rate limiting
- CORS/Helmet
- CSRF protection
- Structured logging
- Centralized errors
- Health/readiness endpoints
- Dark/light animated themes
- Responsive mobile navigation
- Toast notifications
- Skeleton loading
- Transfer confirmation dialog
- GitHub Actions CI
- Backend integration tests
