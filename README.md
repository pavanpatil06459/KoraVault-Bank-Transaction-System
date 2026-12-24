# KoraVault Bank -- Full-Stack Banking Application

A full-stack banking application built with **React, Node.js, Express,
and MongoDB**. KoraVault demonstrates core banking workflows such as
account management, deposits, withdrawals, fund transfers, transaction
history, and transaction reversals, with authentication and security
controls.

> **Project type:** Full-stack demonstration application\
> **Currency:** INR\
> **Frontend:** React + Vite\
> **Backend:** Node.js + Express\
> **Database:** MongoDB

------------------------------------------------------------------------

## Table of Contents

-   [Overview](#overview)
-   [Features](#features)
-   [Technology Stack](#technology-stack)
-   [Application Architecture](#application-architecture)
-   [Core Workflows](#core-workflows)
-   [Authentication and Security](#authentication-and-security)
-   [Project Structure](#project-structure)
-   [API Overview](#api-overview)
-   [Getting Started](#getting-started)
-   [Environment Variables](#environment-variables)
-   [Testing](#testing)
-   [CI](#ci)
-   [Important Implementation Notes](#important-implementation-notes)
-   [Future Improvements](#future-improvements)

------------------------------------------------------------------------

## Overview

KoraVault is a banking application where authenticated users can create
and manage accounts, view balances, deposit and withdraw funds, transfer
money between accounts, and review transaction history.

The application uses a **ledger-based transaction model**. Instead of
directly changing an account balance, financial operations create
transaction and ledger records. Account balances are calculated from
ledger credits and debits. Multi-step financial operations use MongoDB
transactions so related database changes are committed together or
rolled back if an operation fails.

## Features

### Authentication and User Profile

-   User registration and login with email and password.
-   JWT access-token authentication.
-   Refresh-token rotation and logout revocation.
-   Password hashing with bcrypt.
-   Password recovery through an email reset link.
-   Password recovery through a mobile OTP.
-   Profile editing and profile-photo upload.

### Account Management

-   Create and list user accounts.
-   View account details and calculated balance.
-   Freeze and reactivate accounts.
-   Close accounts while preserving financial history.
-   INR as the default account currency.

### Banking Operations

-   Deposit funds.
-   Withdraw funds with insufficient-balance validation.
-   Transfer funds between accounts.
-   Reverse eligible completed transfers.
-   Protect operations against duplicate requests with idempotency keys.
-   Store immutable CREDIT and DEBIT ledger entries.
-   Use MongoDB sessions and transactions for atomic operations.

### Transaction Management

-   View transaction history.
-   Filter by transaction type and status.
-   Search transactions.
-   Filter by date range.
-   Paginate transaction results.
-   View transaction status and reverse eligible transfers.

### Dashboard and User Experience

-   Dashboard with account and transaction summaries.
-   Balance and transaction charts.
-   Responsive navigation.
-   Dark and light themes.
-   Glassmorphism-inspired interface.
-   Loading states, skeletons, and toast notifications.
-   Animated interactions with reduced-motion support.

### Notifications and Operations

-   Email notifications through Nodemailer and Gmail OAuth2.
-   SMS OTP delivery through Twilio.
-   Profile-photo storage using local storage or S3-compatible storage.
-   Security headers, CORS configuration, CSRF protection, and rate
    limiting.
-   Structured logging and centralized error handling.
-   Health and readiness endpoints.
-   Backend integration tests and GitHub Actions CI.

------------------------------------------------------------------------

## Technology Stack

  Area                  Technologies
  --------------------- -------------------------------------------------------
  Frontend              React 19, Vite, React Router
  Styling and UI        Tailwind CSS, Framer Motion, Lucide React
  HTTP and charts       Axios, Recharts
  Backend               Node.js, Express.js
  Database              MongoDB, Mongoose
  Authentication        JWT, bcrypt, refresh-token rotation
  Email                 Nodemailer, Gmail OAuth2
  SMS                   Twilio
  File upload/storage   Multer, AWS SDK, S3-compatible storage
  Security              Helmet, CORS, express-rate-limit, CSRF protection
  Logging               Pino
  Testing               Node.js test runner, Supertest, MongoDB Memory Server
  CI                    GitHub Actions

------------------------------------------------------------------------

## Application Architecture

The frontend communicates with the Express REST API. The backend
validates requests, authenticates users, applies business rules, and
stores data in MongoDB through Mongoose.

``` mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[Express API]
    D --> E[Authentication and Security Middleware]
    E --> F[Routes and Controllers]
    F --> G[Services and Business Logic]
    G --> H[(MongoDB)]
    G --> I[Email Service]
    G --> J[SMS Service]
    G --> K[Profile Photo Storage]
```

### Backend request flow

1.  The user performs an action in the React application.
2.  Axios sends an HTTP request to the Express API.
3.  Middleware checks the request, authentication, and security
    requirements.
4.  The route/controller validates input and calls the relevant service.
5.  The service applies banking rules and performs database operations.
6.  The API returns a success response or a handled error.
7.  The frontend updates the interface and displays feedback.

------------------------------------------------------------------------

## Core Workflows

### 1. Registration and Login

**Registration** 1. The user submits their name, email, mobile number,
and password. 2. The backend validates the input and checks email/mobile
uniqueness. 3. The password is hashed using bcrypt. 4. The user record
is created. 5. The frontend redirects the user to the login page.

**Login** 1. The user submits their email and password. 2. The backend
compares the submitted password with the stored bcrypt hash. 3. On
success, the backend issues an access token and refresh token. 4. The
refresh token is stored as an HTTP-only cookie; its hash is stored in
MongoDB. 5. The frontend uses the access token for authenticated API
requests.

### 2. Access-token Refresh

``` mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant A as Express API
    participant D as MongoDB

    U->>F: Perform authenticated action
    F->>A: API request with access token
    A-->>F: 401 Unauthorized (expired access token)
    F->>A: POST /api/auth/refresh (HTTP-only cookie)
    A->>D: Validate and revoke old refresh token
    A->>D: Store replacement refresh-token hash
    A-->>F: New access token and refresh cookie
    F->>A: Retry original API request
    A-->>F: API response
```

The Axios interceptor handles the refresh request and retries the
original request. If refresh fails, the frontend redirects the user to
login.

### 3. Deposit

1.  The user selects an account and enters an amount.
2.  The backend validates the amount, account ownership, account status,
    and idempotency key.
3.  A MongoDB session is started.
4.  A DEPOSIT transaction and CREDIT ledger entry are created.
5.  The transaction is marked completed and the database transaction is
    committed.
6.  A deposit notification is sent.

The direct deposit endpoint is intended for demo/internal funding. Real
external deposits require a payment provider integration.

### 4. Withdrawal

1.  The user selects an account and enters an amount.
2.  The backend validates the request and account ownership.
3.  The balance is calculated from ledger credits minus debits.
4.  The request is rejected if the account is inactive or the balance is
    insufficient.
5.  A WITHDRAWAL transaction and DEBIT ledger entry are created in a
    MongoDB transaction.
6.  The operation is committed atomically.

### 5. Fund Transfer

``` mermaid
flowchart TD
    A[User submits transfer] --> B[Validate amount and accounts]
    B --> C[Check idempotency key]
    C --> D[Verify ownership and account status]
    D --> E[Check currency and available balance]
    E --> F[Start MongoDB transaction]
    F --> G[Create transfer record]
    G --> H[Create source DEBIT entry]
    H --> I[Create destination CREDIT entry]
    I --> J[Mark transfer COMPLETED]
    J --> K[Commit transaction]
    K --> L[Send notification]
    E -->|Validation fails| M[Return error]
    F -->|Database operation fails| N[Rollback transaction]
```

The source and destination accounts must be valid, active, and use the
same currency. If a database operation fails, the MongoDB transaction
rolls back the related changes.

### 6. Transaction Reversal

Only eligible completed transfers can be reversed. The backend checks
the original transaction, ownership, and whether a reversal already
exists. It then creates a REVERSAL transaction and corresponding ledger
entries in a MongoDB transaction. The original transaction is marked as
reversed. A deterministic reversal key helps prevent duplicate
reversals.

### 7. Ledger-based Balance Calculation

KoraVault does not store a directly editable account balance. The
balance is calculated from ledger entries:

**Balance = Total Credits − Total Debits**

Ledger entries are treated as immutable financial history. Deposits
create credits, withdrawals create debits, and transfers create a debit
for the source account and a credit for the destination account.

------------------------------------------------------------------------

## Authentication and Security

Security-related implementation includes:

-   **Password hashing:** bcrypt is used to hash passwords.
-   **JWT access tokens:** short-lived access tokens are used for
    authenticated API requests.
-   **Refresh-token rotation:** refresh tokens are stored as hashes in
    MongoDB, rotated after use, and revoked on logout.
-   **HTTP-only cookies:** refresh tokens are stored in HTTP-only
    cookies.
-   **CSRF protection:** cookie-authenticated state-changing requests
    require a CSRF token.
-   **Helmet:** adds HTTP security headers.
-   **CORS:** restricts requests to the configured frontend origin and
    credentials policy.
-   **Rate limiting:** applies global and stricter authentication
    request limits.
-   **Input validation and centralized errors:** invalid requests are
    handled consistently.
-   **Pino logging:** structured logs redact sensitive fields such as
    authorization headers, cookies, passwords, and tokens.
-   **Idempotency:** prevents duplicate processing of supported
    financial requests.

> This is a demonstration project, not a real banking service. Do not
> use it to store real financial information or process real funds
> without a professional security review, production-grade
> infrastructure, and the required regulatory and payment-provider
> integrations.

------------------------------------------------------------------------

## Project Structure

``` text
KoraVault-Bank/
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
├── .github/
│   └── workflows/
└── package.json
```

The backend is organized around configuration, controllers, middleware,
models, routes, and services. The frontend contains reusable components,
context providers, pages, and API services.

------------------------------------------------------------------------

## API Overview

All endpoints are served by the Express backend. Protected endpoints
require authentication.

  --------------------------------------------------------------------------------------------
  Method                  Endpoint                                     Purpose
  ----------------------- -------------------------------------------- -----------------------
  POST                    `/api/auth/register`                         Register a user

  POST                    `/api/auth/login`                            Log in

  POST                    `/api/auth/refresh`                          Refresh access token

  POST                    `/api/auth/logout`                           Log out and revoke
                                                                       refresh token

  GET                     `/api/auth/profile`                          Get user profile

  PATCH                   `/api/auth/profile`                          Update user profile

  POST                    `/api/auth/profile/photo`                    Upload profile photo

  POST                    `/api/auth/forgot-password`                  Request email password
                                                                       reset

  POST                    `/api/auth/forgot-password/mobile`           Request mobile OTP

  POST                    `/api/auth/forgot-password/mobile/verify`    Verify mobile OTP

  POST                    `/api/auth/reset-password/:token`            Reset password

  POST                    `/api/accounts/`                             Create account

  GET                     `/api/accounts/`                             List user accounts

  GET                     `/api/accounts/:accountId`                   Get account details

  GET                     `/api/accounts/:accountId/balance`           Get calculated balance

  POST                    `/api/accounts/:accountId/deposit`           Deposit funds

  POST                    `/api/accounts/:accountId/withdraw`          Withdraw funds

  POST                    `/api/accounts/:accountId/deactivate`        Freeze account

  POST                    `/api/accounts/:accountId/reactivate`        Reactivate account

  DELETE                  `/api/accounts/:accountId`                   Close account

  POST                    `/api/transactions/`                         Transfer funds

  GET                     `/api/transactions/`                         List transaction
                                                                       history

  POST                    `/api/transactions/:transactionId/reverse`   Reverse eligible
                                                                       transfer

  POST                    `/api/payments/webhook`                      Handle signed payment
                                                                       webhook

  GET                     `/health`                                    Health check

  GET                     `/ready`                                     Readiness check
  --------------------------------------------------------------------------------------------

Transaction history supports pagination and filters such as transaction
type, status, search, and date range.

------------------------------------------------------------------------

## Testing

Backend tests use the Node.js test runner, Supertest, and MongoDB Memory
Server.

The documented test coverage includes: - Registration and login. -
Deposits and withdrawals. - Transfers and transaction reversals. -
Account details and account status changes. - Signed payment webhook
handling. - Mobile OTP password recovery.

Run the test command configured in `package.json`. Frontend validation
commands documented by the project are:

``` bash
npm run lint
npm run build
```

Run frontend commands from the `Frontend` directory.

------------------------------------------------------------------------

## CI

GitHub Actions CI is configured to run: - Backend tests. - Frontend lint
checks. - Frontend production build.

The workflow uses Node.js 22.

------------------------------------------------------------------------

## Author
**Pawan Patil**

------------------------------------------------------------------------

If you find this project useful, feel free to explore the code, raise an
issue, or suggest an improvement.
