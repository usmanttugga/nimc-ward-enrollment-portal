# Design Document

## Overview

The NIMC Ward Enrollment Portal is a multi-tenant SaaS web application that replaces Excel-based enrollment reporting with a centralized, role-aware platform. Two actor types interact with the system:

- **FEPs** register with a Device ID, submit daily ward enrollment figures, and view their own submission history.
- **Admins** approve FEP accounts, monitor enrollment aggregated across the TD → State → LGA → Ward hierarchy, and export CSV reports.

The system is designed around three logical services — Auth, Enrollment, and Report — each with clear boundaries. All submissions are immutable after creation, and every action is timestamped for audit purposes.

### Technology Stack

| Layer | Choice | Rationale |
|---|---|---|
| Frontend | React (TypeScript) + Vite | Component model suits role-based UI; fast dev cycle |
| Styling | Tailwind CSS | Utility-first, consistent design without a heavy component library |
| Backend | Node.js + Express (TypeScript) | Lightweight, well-understood REST API layer |
| Database | PostgreSQL | Relational model fits the strict geographic hierarchy; strong ACID guarantees for immutable submissions |
| ORM | Prisma | Type-safe schema, migrations, and query builder |
| Auth | JWT (access token) + HTTP-only refresh cookie | Stateless sessions; 8-hour inactivity enforced via token expiry |
| Email | Nodemailer (SMTP) | Approval/notification emails |
| CSV Export | `csv-stringify` (Node.js) | Streaming CSV generation matching the Excel template columns |
| Hosting | Any Node-compatible PaaS (e.g., Railway, Render) | Minimal ops overhead for a SaaS deployment |

---

## Architecture

The system follows a classic three-tier architecture: React SPA → REST API → PostgreSQL.

```mermaid
graph TD
    subgraph Browser
        FEP_UI[FEP Dashboard / Submission Form]
        Admin_UI[Admin Dashboard / Reports]
    end

    subgraph API Server (Express)
        AuthRouter[/auth/*]
        EnrollRouter[/enrollments/*]
        ReportRouter[/reports/*]
        UserRouter[/users/*]
        AuthMiddleware[JWT Auth Middleware]
        RoleMiddleware[Role Guard Middleware]
    end

    subgraph Services
        AuthService
        EnrollmentService
        ReportService
    end

    subgraph Data
        DB[(PostgreSQL)]
        EmailProvider[SMTP / Email]
    end

    FEP_UI -->|HTTPS REST| AuthRouter
    FEP_UI -->|HTTPS REST| EnrollRouter
    Admin_UI -->|HTTPS REST| ReportRouter
    Admin_UI -->|HTTPS REST| UserRouter

    AuthRouter --> AuthMiddleware --> AuthService
    EnrollRouter --> AuthMiddleware --> RoleMiddleware --> EnrollmentService
    ReportRouter --> AuthMiddleware --> RoleMiddleware --> ReportService
    UserRouter --> AuthMiddleware --> RoleMiddleware --> AuthService

    AuthService --> DB
    EnrollmentService --> DB
    ReportService --> DB
    AuthService --> EmailProvider
```

### Request Lifecycle

1. Browser sends request with `Authorization: Bearer <access_token>` header.
2. `AuthMiddleware` validates the JWT and attaches `req.user` (id, role).
3. `RoleMiddleware` checks `req.user.role` against the route's required role.
4. The relevant service executes business logic against PostgreSQL via Prisma.
5. Response is returned as JSON (or a CSV stream for export endpoints).

---

## Components and Interfaces

### Auth Service

Handles registration, login, session management, and account lifecycle.

**Endpoints:**

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | None | FEP self-registration |
| POST | `/auth/login` | None | Credential validation, JWT issuance |
| POST | `/auth/logout` | JWT | Invalidate refresh cookie |
| POST | `/auth/refresh` | Refresh cookie | Issue new access token |
| GET | `/users` | Admin | List all FEP accounts with status |
| PATCH | `/users/:id/approve` | Admin | Approve pending FEP |
| PATCH | `/users/:id/deactivate` | Admin | Deactivate active FEP |
| PATCH | `/users/:id` | Admin | Edit FEP TD/state/LGA/ward/Device ID |

**JWT Strategy:**
- Access token: 15-minute expiry, signed with `ACCESS_TOKEN_SECRET`
- Refresh token: 8-hour expiry, stored in HTTP-only `Secure` cookie
- Inactivity enforcement: refresh token expiry acts as the 8-hour inactivity window (Req 2.5)

### Enrollment Service

Handles submission creation, duplicate prevention, and history retrieval.

**Endpoints:**

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/enrollments` | FEP | Submit daily enrollment record |
| GET | `/enrollments/me` | FEP | Paginated submission history for logged-in FEP |
| GET | `/enrollments/:id` | Admin | View single submission detail |

### Report Service

Handles aggregated views and CSV export.

**Endpoints:**

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/reports/td-summary` | Admin | TD1–TD6 totals + grand total |
| GET | `/reports/breakdown` | Admin | Drill-down: `?level=state&td=TD1` etc. |
| GET | `/reports/export` | Admin | CSV download with filter params |
| GET | `/reports/export/td-summary` | Admin | TD Summary CSV download |

**Filter query params for `/reports/export`:** `td`, `state`, `lga`, `ward`, `fepName`, `dateFrom`, `dateTo`

### Frontend Components

```
src/
  pages/
    LoginPage
    RegisterPage
    FepDashboard          ← submission history + cumulative total
    SubmissionFormPage    ← daily enrollment form
    AdminDashboard        ← TD summary + drill-down
    AdminUsersPage        ← FEP account management
    AdminReportsPage      ← filter + export UI
  components/
    ProtectedRoute        ← redirects unauthenticated users
    RoleRoute             ← renders 403 for wrong role
    TdSummaryTable
    DrillDownTable
    SubmissionHistoryTable
    ExportButton
    UserManagementTable
```

---

## Data Models

### PostgreSQL Schema (Prisma)

```prisma
model User {
  id          String       @id @default(uuid())
  fullName    String
  email       String       @unique
  passwordHash String
  role        Role         @default(FEP)
  status      AccountStatus @default(PENDING)
  td          String
  state       String
  lga         String
  ward        String
  deviceId    String       @unique
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  enrollments Enrollment[]
}

model Enrollment {
  id               String   @id @default(uuid())
  fepId            String
  fep              User     @relation(fields: [fepId], references: [id])
  td               String
  state            String
  lga              String
  ward             String
  deviceId         String
  submissionDate   DateTime @db.Date
  enrollmentFigure Int
  issues           String?
  receivedAt       DateTime @default(now())   // server-side immutable timestamp

  @@unique([fepId, submissionDate])           // prevents duplicate per FEP per day
}

enum Role {
  ADMIN
  FEP
}

enum AccountStatus {
  PENDING
  ACTIVE
  DEACTIVATED
}
```

### Key Design Decisions

- `submissionDate` is a `Date` (no time component) — the uniqueness constraint `[fepId, submissionDate]` enforces one submission per FEP per day (Req 4.5).
- `receivedAt` is set by the server at insert time and is never exposed as an editable field (Req 8.1).
- `deviceId` is denormalized onto `Enrollment` so that historical records remain accurate even if an admin later edits the FEP's device assignment (Req 8.3).
- No `UPDATE` or `DELETE` operations are permitted on `Enrollment` rows — the service layer enforces immutability (Req 8.4).
- Geographic fields (`td`, `state`, `lga`, `ward`) are stored as strings. A future enhancement could normalize these into lookup tables, but string storage keeps the initial implementation simple and matches the Excel template structure.

### Aggregation Strategy

The TD Summary and drill-down views are computed via SQL `GROUP BY` aggregations on the `Enrollment` table:

```sql
-- TD Summary
SELECT td, SUM(enrollment_figure) AS total
FROM enrollments
GROUP BY td
ORDER BY td;
```

For the 60-second freshness requirement (Req 6.6), aggregations are computed on-demand (no caching layer needed at this scale). If query performance degrades, a materialized view refreshed every 60 seconds can be introduced without API changes.


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Registration field validation

*For any* registration request where one or more required fields (full name, email, password, state, LGA, ward, TD, Device ID) are absent or composed entirely of whitespace, the Auth Service SHALL reject the request and the database SHALL contain no new user record.

**Validates: Requirements 1.2, 1.5**

---

### Property 2: New FEP account defaults to PENDING status

*For any* valid registration payload, the resulting user account SHALL have status `PENDING` and role `FEP` immediately after creation.

**Validates: Requirements 1.5, 9.1**

---

### Property 3: Login succeeds only for valid credentials

*For any* registered active account, submitting the correct email and password SHALL return a signed JWT access token; submitting any incorrect password or unregistered email SHALL not return a token.

**Validates: Requirements 2.2, 2.3**

---

### Property 4: Generic error message for invalid credentials

*For any* failed login attempt — whether the email does not exist or the password is wrong — the error response body SHALL be identical, revealing no information about which field caused the failure.

**Validates: Requirements 2.3**

---

### Property 5: Unauthenticated requests are rejected on all protected routes

*For any* API route that requires authentication, a request sent without a valid JWT SHALL receive a 401 response, regardless of which route is targeted.

**Validates: Requirements 2.6**

---

### Property 6: Account status transitions are enforced

*For any* account in `PENDING` status, the Auth Service SHALL reject login attempts. *For any* account transitioned to `DEACTIVATED`, the Auth Service SHALL reject subsequent login attempts. *For any* account transitioned from `PENDING` to `ACTIVE`, the FEP SHALL be able to log in successfully.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 7: Enrollment submission input validation

*For any* enrollment submission where the enrollment figure is negative, non-integer, or absent, or where the submission date is absent, the Enrollment Service SHALL reject the request and no record SHALL be persisted.

**Validates: Requirements 4.2, 4.3**

---

### Property 8: Submission round-trip preserves all fields

*For any* valid enrollment submission, retrieving the stored record SHALL return the same td, state, lga, ward, deviceId, submissionDate, enrollmentFigure, fepId, and a server-assigned `receivedAt` timestamp that was not supplied by the client.

**Validates: Requirements 4.4, 8.1, 8.2**

---

### Property 9: Duplicate submission rejection

*For any* FEP and any calendar date, submitting a second enrollment record for the same date SHALL be rejected with an error, and the original record SHALL remain unchanged.

**Validates: Requirements 4.5**

---

### Property 10: Submission history is in reverse chronological order

*For any* FEP with multiple submissions, the list returned by `GET /enrollments/me` SHALL be ordered with the most recent `submissionDate` first.

**Validates: Requirements 4.6**

---

### Property 11: Cumulative total equals sum of all submission figures

*For any* FEP, the cumulative enrollment total returned by the dashboard API SHALL equal the arithmetic sum of all `enrollmentFigure` values across that FEP's submissions.

**Validates: Requirements 5.2**

---

### Property 12: TD summary aggregation correctness

*For any* set of enrollment records, the TD summary SHALL report, for each TD, a total equal to the sum of all `enrollmentFigure` values for records belonging to that TD; and the grand total SHALL equal the sum of all TD totals.

**Validates: Requirements 6.1, 6.5**

---

### Property 13: Drill-down consistency

*For any* drill-down query (TD → state, state → LGA, LGA → ward), every row in the result SHALL belong to the selected parent geographic unit, and the sum of the child totals SHALL equal the parent's total as reported by the level above.

**Validates: Requirements 6.2, 6.3, 6.4**

---

### Property 14: Filter correctness

*For any* combination of filter parameters (TD, state, LGA, ward, date range, FEP name), every record in the filtered result SHALL satisfy all applied filter criteria, and no record satisfying all criteria SHALL be absent from the result.

**Validates: Requirements 7.1, 7.2**

---

### Property 15: CSV export contains all required columns

*For any* export of filtered enrollment data, the generated CSV SHALL contain exactly the columns: S/No, FEP name, state, LGA, ward, Device ID, date, enrollment figure, issues/complaints — and each row SHALL correspond to a matching submission record.

**Validates: Requirements 7.3**

---

### Property 16: Submission immutability

*For any* existing enrollment submission, any attempt to update or delete it via the API SHALL be rejected, and the stored record SHALL remain identical to its original state.

**Validates: Requirements 8.4**

---

### Property 17: Role-based access control enforcement

*For any* API route designated as admin-only, a request bearing a valid FEP-role JWT SHALL receive a 403 response. *For any* API route designated as admin-only, a request bearing a valid admin-role JWT SHALL not be rejected on the basis of role.

**Validates: Requirements 9.2, 9.3**

---

## Error Handling

### Validation Errors (400)

All input validation failures return a structured JSON body:

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Human-readable description",
  "fields": ["fieldName"]   // optional, only for field-level errors
}
```

Validation errors are returned for: missing required fields, invalid enrollment figures, duplicate submissions, and malformed date values.

### Authentication Errors (401)

Returned when no token is present or the token is expired/invalid:

```json
{ "error": "UNAUTHORIZED", "message": "Authentication required" }
```

Login failures always return the same body regardless of whether the email or password was wrong (Req 2.3):

```json
{ "error": "INVALID_CREDENTIALS", "message": "Invalid email or password" }
```

### Authorization Errors (403)

Returned when a valid token exists but the role is insufficient:

```json
{ "error": "FORBIDDEN", "message": "Insufficient permissions" }
```

### Conflict Errors (409)

Returned for uniqueness violations (duplicate email, duplicate Device ID, duplicate submission):

```json
{ "error": "CONFLICT", "message": "A record for this date already exists" }
```

### Server Errors (500)

Unhandled exceptions are caught by a global Express error handler. The response body never exposes stack traces or internal details in production:

```json
{ "error": "INTERNAL_ERROR", "message": "An unexpected error occurred" }
```

All errors are logged server-side with a correlation ID for traceability.

### Immutability Enforcement

The Enrollment Service has no `PUT`, `PATCH`, or `DELETE` handlers for `/enrollments/:id`. Any such request returns 405 Method Not Allowed. The service layer additionally has no update/delete methods for enrollment records, providing defense in depth.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** verify specific examples, integration points, and edge cases.
- **Property-based tests** verify universal correctness across randomized inputs.

### Property-Based Testing

**Library:** `fast-check` (TypeScript/Node.js)

Each property-based test runs a minimum of **100 iterations**. Each test is tagged with a comment referencing the design property it validates.

Tag format: `// Feature: nimc-ward-enrollment-portal, Property {N}: {property_text}`

Each correctness property defined above maps to exactly one property-based test:

| Design Property | Test Description | fast-check Arbitraries |
|---|---|---|
| P1: Registration field validation | Generate registration payloads with random missing/empty fields; assert 400 | `fc.record(...)` with optional fields |
| P2: New FEP defaults to PENDING | Generate valid registration payloads; assert status=PENDING, role=FEP | `fc.record(...)` with valid string generators |
| P3: Login credential correctness | Generate valid users; assert correct creds → token, wrong creds → no token | `fc.emailAddress()`, `fc.string()` |
| P4: Generic error message | Generate wrong email/wrong password variants; assert identical error body | `fc.oneof(...)` |
| P5: Unauthenticated rejection | Generate all protected route paths; assert 401 without token | `fc.constantFrom(...routes)` |
| P6: Account status transitions | Generate accounts in each status; assert login behavior matches status | `fc.constantFrom('PENDING','ACTIVE','DEACTIVATED')` |
| P7: Enrollment input validation | Generate invalid enrollment figures (negative, float, string); assert 400 | `fc.oneof(fc.float({max:-0.01}), fc.string())` |
| P8: Submission round-trip | Generate valid submissions; submit then retrieve; assert field equality | `fc.record(...)` with date and integer arbitraries |
| P9: Duplicate submission rejection | Generate FEP + date; submit twice; assert second is 409 | `fc.record(...)` |
| P10: History ordering | Generate N submissions with random dates; assert descending order | `fc.array(fc.record({date: fc.date()}))` |
| P11: Cumulative total | Generate N submissions; assert API total = arithmetic sum | `fc.array(fc.integer({min:0}))` |
| P12: TD summary aggregation | Generate enrollment records across TDs; assert per-TD sums and grand total | `fc.array(fc.record({td: fc.constantFrom(...), figure: fc.integer({min:0})}))` |
| P13: Drill-down consistency | Generate records; assert child sums equal parent total at each level | Same as P12 |
| P14: Filter correctness | Generate records + random filter combos; assert all results match all filters | `fc.record(...)` with filter arbitraries |
| P15: CSV export columns | Generate filtered submissions; export CSV; assert all required column headers present | `fc.array(fc.record(...))` |
| P16: Submission immutability | Generate existing submission IDs; attempt PATCH/DELETE; assert 405 | `fc.uuid()` |
| P17: RBAC enforcement | Generate admin routes + FEP tokens; assert 403; generate admin tokens; assert not 403 | `fc.constantFrom(...adminRoutes)` |

### Unit Tests

Unit tests use **Jest** and focus on:

- Specific examples: successful registration, login, submission, approval flows
- Integration points: Prisma query results mapped correctly to API responses
- Edge cases: empty issues field, submission date at midnight UTC, FEP with zero submissions
- Email notification: mock SMTP transport, assert `sendMail` called with correct recipient and subject on registration and approval

### Test Structure

```
tests/
  unit/
    auth.service.test.ts
    enrollment.service.test.ts
    report.service.test.ts
  property/
    auth.property.test.ts       // P1–P6, P17
    enrollment.property.test.ts // P7–P11, P16
    report.property.test.ts     // P12–P15
  integration/
    api.integration.test.ts     // end-to-end route tests with test DB
```

### Test Database

Integration and property tests run against a dedicated PostgreSQL test database, reset between test runs using Prisma's `migrate reset --force`. Property tests that require database state use `beforeEach` to seed and `afterEach` to clean up.
