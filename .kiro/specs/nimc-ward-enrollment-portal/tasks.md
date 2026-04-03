# Implementation Plan: NIMC Ward Enrollment Portal

## Overview

Implement the NIMC Ward Enrollment Portal as a monorepo with a React (TypeScript) + Vite frontend and a Node.js + Express (TypeScript) backend, backed by PostgreSQL via Prisma. Tasks are ordered so each step builds on the previous, ending with full integration.

## Tasks

- [x] 1. Scaffold monorepo and project structure
  - Create root `package.json` with workspaces: `packages/backend` and `packages/frontend`
  - Initialise `packages/backend` with TypeScript, Express, Prisma, Jest, fast-check, and ts-jest
  - Initialise `packages/frontend` with Vite, React, TypeScript, and Tailwind CSS
  - Add shared `tsconfig.json` base and per-package configs
  - Add `.env.example` files for both packages documenting required env vars (`DATABASE_URL`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `SMTP_*`)
  - _Requirements: all_

- [x] 2. Define database schema and run initial migration
  - [x] 2.1 Write Prisma schema with `User`, `Enrollment`, `Role`, and `AccountStatus` models exactly as specified in the design
    - Include `@@unique([fepId, submissionDate])` constraint on `Enrollment`
    - Include `deviceId @unique` on `User`
    - _Requirements: 1.1, 4.4, 4.5, 8.1, 8.2_
  - [ ]* 2.2 Write property test for schema uniqueness constraints (Property 9)
    - **Property 9: Duplicate submission rejection**
    - **Validates: Requirements 4.5**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 9: Duplicate submission rejection`

- [x] 3. Implement Auth Service — registration and login
  - [x] 3.1 Create `AuthService` class in `packages/backend/src/services/auth.service.ts`
    - Implement `register(dto)`: validate all required fields, hash password with bcrypt, create user with `status=PENDING, role=FEP`, throw `CONFLICT` on duplicate email or deviceId
    - Implement `login(email, password)`: verify credentials, check `status=ACTIVE`, return signed JWT access token (15 min) and set HTTP-only refresh cookie (8 h)
    - Implement `refresh(cookie)`: validate refresh token, issue new access token
    - Implement `logout(res)`: clear refresh cookie
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.2, 2.3, 2.5, 3.4_
  - [ ]* 3.2 Write property test for registration field validation (Property 1)
    - **Property 1: Registration field validation**
    - **Validates: Requirements 1.2, 1.5**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 1: Registration field validation`
  - [ ]* 3.3 Write property test for new FEP account defaults (Property 2)
    - **Property 2: New FEP account defaults to PENDING status**
    - **Validates: Requirements 1.5, 9.1**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 2: New FEP account defaults to PENDING status`
  - [ ]* 3.4 Write property test for login credential correctness (Property 3)
    - **Property 3: Login succeeds only for valid credentials**
    - **Validates: Requirements 2.2, 2.3**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 3: Login succeeds only for valid credentials`
  - [ ]* 3.5 Write property test for generic error message on failed login (Property 4)
    - **Property 4: Generic error message for invalid credentials**
    - **Validates: Requirements 2.3**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 4: Generic error message for invalid credentials`
  - [ ]* 3.6 Write unit tests for AuthService
    - Test successful registration, duplicate email rejection, duplicate deviceId rejection
    - Test login with correct credentials, wrong password, non-existent email
    - Test PENDING and DEACTIVATED accounts are blocked from login
    - _Requirements: 1.2, 1.3, 1.4, 2.2, 2.3, 3.4_

- [x] 4. Implement JWT middleware and role guards
  - [x] 4.1 Create `authenticate` middleware in `packages/backend/src/middleware/auth.middleware.ts`
    - Validate `Authorization: Bearer <token>` header, attach `req.user` (id, role), return 401 on missing or invalid token
    - _Requirements: 2.6, 9.1_
  - [x] 4.2 Create `requireRole(...roles)` middleware in `packages/backend/src/middleware/role.middleware.ts`
    - Check `req.user.role` against allowed roles, return 403 if insufficient
    - _Requirements: 9.2, 9.3_
  - [ ]* 4.3 Write property test for unauthenticated request rejection (Property 5)
    - **Property 5: Unauthenticated requests are rejected on all protected routes**
    - **Validates: Requirements 2.6**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 5: Unauthenticated requests are rejected on all protected routes`
  - [ ]* 4.4 Write property test for RBAC enforcement (Property 17)
    - **Property 17: Role-based access control enforcement**
    - **Validates: Requirements 9.2, 9.3**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 17: Role-based access control enforcement`

- [x] 5. Implement Auth routes and admin user management
  - [x] 5.1 Create `packages/backend/src/routes/auth.router.ts` wiring `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh` to `AuthService`
    - _Requirements: 1.1, 2.1, 2.2_
  - [x] 5.2 Create `packages/backend/src/routes/users.router.ts` with admin-only routes
    - `GET /users` — list all FEP accounts with status
    - `PATCH /users/:id/approve` — set status to ACTIVE
    - `PATCH /users/:id/deactivate` — set status to DEACTIVATED
    - `PATCH /users/:id` — edit TD, state, LGA, ward, deviceId
    - Apply `authenticate` + `requireRole('ADMIN')` to all user management routes
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  - [ ]* 5.3 Write property test for account status transitions (Property 6)
    - **Property 6: Account status transitions are enforced**
    - **Validates: Requirements 3.2, 3.3, 3.4**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 6: Account status transitions are enforced`
  - [ ]* 5.4 Write unit tests for user management routes
    - Test approve, deactivate, and edit flows
    - Test that FEP role cannot access `/users` routes (403)
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 9.2_

- [x] 6. Implement email notification service
  - [x] 6.1 Create `packages/backend/src/services/email.service.ts` using Nodemailer
    - Implement `sendRegistrationPendingToAdmin(fepName, email)` — notifies admin of new pending registration
    - Implement `sendAccountApprovedToFep(fepEmail, fepName)` — notifies FEP their account is approved
    - Configure SMTP transport from env vars; use a mock transport in test environment
    - _Requirements: 1.6, 3.2_
  - [ ]* 6.2 Write unit tests for EmailService
    - Mock SMTP transport; assert `sendMail` called with correct recipient and subject for both notification types
    - _Requirements: 1.6, 3.2_
  - [x] 6.3 Wire `EmailService` calls into `AuthService.register` (admin notification) and the approve endpoint (FEP notification)
    - _Requirements: 1.6, 3.2_

- [x] 7. Checkpoint — Auth layer complete
  - Ensure all auth, middleware, and email tests pass, ask the user if questions arise.

- [x] 8. Implement Enrollment Service
  - [x] 8.1 Create `EnrollmentService` in `packages/backend/src/services/enrollment.service.ts`
    - Implement `submit(fepId, dto)`: validate figure is non-negative integer and date is present; copy td/state/lga/ward/deviceId from FEP record; set `receivedAt` server-side; throw 409 on duplicate `[fepId, submissionDate]`
    - Implement `getHistory(fepId, page, pageSize)`: return submissions ordered by `submissionDate DESC` with cumulative total
    - Implement `getById(id)`: return single submission for admin view
    - No update or delete methods — immutability by design
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.2, 5.3, 8.1, 8.2, 8.3, 8.4_
  - [ ]* 8.2 Write property test for enrollment input validation (Property 7)
    - **Property 7: Enrollment submission input validation**
    - **Validates: Requirements 4.2, 4.3**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 7: Enrollment submission input validation`
  - [ ]* 8.3 Write property test for submission round-trip field preservation (Property 8)
    - **Property 8: Submission round-trip preserves all fields**
    - **Validates: Requirements 4.4, 8.1, 8.2**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 8: Submission round-trip preserves all fields`
  - [ ]* 8.4 Write property test for duplicate submission rejection (Property 9)
    - **Property 9: Duplicate submission rejection**
    - **Validates: Requirements 4.5**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 9: Duplicate submission rejection`
  - [ ]* 8.5 Write property test for submission history ordering (Property 10)
    - **Property 10: Submission history is in reverse chronological order**
    - **Validates: Requirements 4.6**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 10: Submission history is in reverse chronological order`
  - [ ]* 8.6 Write property test for cumulative total correctness (Property 11)
    - **Property 11: Cumulative total equals sum of all submission figures**
    - **Validates: Requirements 5.2**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 11: Cumulative total equals sum of all submission figures`
  - [ ]* 8.7 Write property test for submission immutability (Property 16)
    - **Property 16: Submission immutability**
    - **Validates: Requirements 8.4**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 16: Submission immutability`
  - [ ]* 8.8 Write unit tests for EnrollmentService
    - Test valid submission, negative figure rejection, missing date rejection, duplicate rejection
    - Test history pagination and ordering
    - Test cumulative total with zero submissions and multiple submissions
    - _Requirements: 4.2, 4.3, 4.5, 4.6, 5.2_

- [x] 9. Implement Enrollment routes
  - Create `packages/backend/src/routes/enrollments.router.ts`
  - `POST /enrollments` — FEP role, calls `EnrollmentService.submit`
  - `GET /enrollments/me` — FEP role, calls `EnrollmentService.getHistory` with pagination query params
  - `GET /enrollments/:id` — Admin role, calls `EnrollmentService.getById`
  - Register 405 handler for `PUT /enrollments/:id`, `PATCH /enrollments/:id`, `DELETE /enrollments/:id`
  - Apply `authenticate` + `requireRole` to all routes
  - _Requirements: 4.1, 4.2, 4.4, 4.6, 8.4_

- [x] 10. Checkpoint — Enrollment layer complete
  - Ensure all enrollment service and route tests pass, ask the user if questions arise.

- [x] 11. Implement Report Service
  - [x] 11.1 Create `ReportService` in `packages/backend/src/services/report.service.ts`
    - Implement `getTdSummary()`: `GROUP BY td` aggregation returning per-TD totals and grand total
    - Implement `getBreakdown(level, parentValue)`: drill-down aggregation for state/LGA/ward levels
    - Implement `getFiltered(filters)`: query with optional `td`, `state`, `lga`, `ward`, `fepName`, `dateFrom`, `dateTo` filters; return matching submissions
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2_
  - [ ]* 11.2 Write property test for TD summary aggregation correctness (Property 12)
    - **Property 12: TD summary aggregation correctness**
    - **Validates: Requirements 6.1, 6.5**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 12: TD summary aggregation correctness`
  - [ ]* 11.3 Write property test for drill-down consistency (Property 13)
    - **Property 13: Drill-down consistency**
    - **Validates: Requirements 6.2, 6.3, 6.4**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 13: Drill-down consistency`
  - [ ]* 11.4 Write property test for filter correctness (Property 14)
    - **Property 14: Filter correctness**
    - **Validates: Requirements 7.1, 7.2**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 14: Filter correctness`
  - [ ]* 11.5 Write unit tests for ReportService
    - Test TD summary with known seed data
    - Test drill-down at each level (state, LGA, ward)
    - Test filter with each individual filter param and combined params
    - Test empty result when no records match filters
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 7.1, 7.2_

- [x] 12. Implement CSV export endpoints
  - [x] 12.1 Add `exportFiltered(filters, res)` to `ReportService` using `csv-stringify` streaming to the HTTP response
    - Columns: S/No, FEP name, state, LGA, ward, Device ID, date, enrollment figure, issues/complaints
    - Set `Content-Type: text/csv` and `Content-Disposition: attachment` headers
    - _Requirements: 7.3_
  - [x] 12.2 Add `exportTdSummary(res)` to `ReportService` streaming TD Summary CSV
    - Columns: TD, total enrollment, grand total
    - _Requirements: 7.4_
  - [x] 12.3 Create `packages/backend/src/routes/reports.router.ts`
    - `GET /reports/td-summary` — Admin, calls `getTdSummary`
    - `GET /reports/breakdown` — Admin, calls `getBreakdown` with `?level=&td=` etc.
    - `GET /reports/export` — Admin, calls `exportFiltered`
    - `GET /reports/export/td-summary` — Admin, calls `exportTdSummary`
    - Apply `authenticate` + `requireRole('ADMIN')` to all routes
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  - [ ]* 12.4 Write property test for CSV export columns (Property 15)
    - **Property 15: CSV export contains all required columns**
    - **Validates: Requirements 7.3**
    - Tag: `// Feature: nimc-ward-enrollment-portal, Property 15: CSV export contains all required columns`
  - [ ]* 12.5 Write unit tests for CSV export
    - Test filtered export includes all required column headers
    - Test TD summary export structure
    - Test empty-result export produces header row only
    - _Requirements: 7.3, 7.4, 7.5_

- [x] 13. Wire Express app and global error handler
  - Create `packages/backend/src/app.ts` mounting all routers under their paths
  - Add global error-handling middleware returning structured JSON for 400/401/403/404/409/500 as specified in the design
  - Add `packages/backend/src/server.ts` entry point
  - _Requirements: all error handling_

- [x] 14. Checkpoint — Backend complete
  - Ensure all backend tests pass, ask the user if questions arise.

- [x] 15. Implement frontend auth context and API client
  - [x] 15.1 Create `packages/frontend/src/api/client.ts` — Axios instance with base URL, `Authorization` header injection from stored access token, and automatic token refresh on 401 using the refresh endpoint
    - _Requirements: 2.4, 2.5_
  - [x] 15.2 Create `packages/frontend/src/context/AuthContext.tsx` — React context providing `user`, `login`, `logout`, `register` functions and loading state; persist access token in memory (not localStorage)
    - _Requirements: 2.4, 9.4_

- [x] 16. Implement ProtectedRoute and RoleRoute components
  - Create `packages/frontend/src/components/ProtectedRoute.tsx` — redirects unauthenticated users to `/login`
  - Create `packages/frontend/src/components/RoleRoute.tsx` — renders a 403 page for users with the wrong role
  - Wire both into the React Router route tree in `App.tsx`
  - _Requirements: 2.6, 9.2, 9.4_

- [x] 17. Implement Login and Register pages
  - [x] 17.1 Create `packages/frontend/src/pages/LoginPage.tsx`
    - Form with email and password fields; call `AuthContext.login`; redirect to role-appropriate dashboard on success; display generic error on failure
    - _Requirements: 2.1, 2.2, 2.3_
  - [x] 17.2 Create `packages/frontend/src/pages/RegisterPage.tsx`
    - Form collecting full name, email, password, state, LGA, ward, TD, Device ID; call `AuthContext.register`; show success message indicating pending approval
    - _Requirements: 1.1, 1.2, 1.5_

- [x] 18. Implement FEP Dashboard and Submission Form pages
  - [x] 18.1 Create `packages/frontend/src/components/SubmissionHistoryTable.tsx`
    - Paginated table showing date, enrollment figure, issues/complaints in reverse chronological order
    - _Requirements: 5.3_
  - [x] 18.2 Create `packages/frontend/src/pages/FepDashboard.tsx`
    - Display assigned ward, LGA, state, TD, Device ID; cumulative total; `SubmissionHistoryTable`; link to submission form
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [x] 18.3 Create `packages/frontend/src/pages/SubmissionFormPage.tsx`
    - Form pre-populated with FEP's geographic fields and Device ID; date picker; enrollment figure input; optional issues textarea; submit via API; show duplicate error if 409
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [x] 19. Implement Admin Dashboard page
  - [x] 19.1 Create `packages/frontend/src/components/TdSummaryTable.tsx`
    - Table showing TD1–TD6 totals and grand total; each TD row is clickable to trigger drill-down
    - _Requirements: 6.1, 6.5_
  - [x] 19.2 Create `packages/frontend/src/components/DrillDownTable.tsx`
    - Generic table for state/LGA/ward breakdown; each row clickable to drill deeper
    - _Requirements: 6.2, 6.3, 6.4_
  - [x] 19.3 Create `packages/frontend/src/pages/AdminDashboard.tsx`
    - Compose `TdSummaryTable` and `DrillDownTable`; fetch from `/reports/td-summary` and `/reports/breakdown`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 20. Implement Admin Users page
  - [x] 20.1 Create `packages/frontend/src/components/UserManagementTable.tsx`
    - Table listing all FEP accounts with status badges; approve, deactivate, and edit action buttons per row
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  - [x] 20.2 Create `packages/frontend/src/pages/AdminUsersPage.tsx`
    - Fetch from `GET /users`; render `UserManagementTable`; wire approve/deactivate/edit actions to their respective PATCH endpoints
    - _Requirements: 3.1, 3.2, 3.3, 3.5_

- [x] 21. Implement Admin Reports page and ExportButton
  - [x] 21.1 Create `packages/frontend/src/components/ExportButton.tsx`
    - Button that triggers a file download by calling the export endpoint with current filter params; disabled when result set is empty
    - _Requirements: 7.3, 7.4, 7.5_
  - [x] 21.2 Create `packages/frontend/src/pages/AdminReportsPage.tsx`
    - Filter controls for TD, state, LGA, ward, date range, FEP name; filtered results table; `ExportButton` for filtered export and TD summary export; empty state message when no results
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 22. Wire frontend routing and navigation
  - Configure React Router in `App.tsx` with all routes wrapped in `ProtectedRoute` / `RoleRoute` as appropriate
  - Add role-aware navigation bar rendering only links relevant to the authenticated user's role
  - _Requirements: 2.6, 9.4_

- [x] 23. Write integration tests
  - [ ]* 23.1 Write integration tests in `tests/integration/api.integration.test.ts`
    - Test full registration → admin approval → FEP login → submission → history flow against test database
    - Test admin login → TD summary → drill-down → CSV export flow
    - Test that PENDING and DEACTIVATED FEPs cannot log in
    - Test 405 on PUT/PATCH/DELETE `/enrollments/:id`
    - Reset test database with `prisma migrate reset --force` in `beforeAll`
    - _Requirements: 1.5, 2.2, 3.2, 3.3, 4.4, 4.5, 6.1, 7.3, 8.4_

- [x] 24. Final checkpoint — All tests pass
  - Ensure all unit, property, and integration tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use `fast-check` with a minimum of 100 iterations per property; each is tagged with the format `// Feature: nimc-ward-enrollment-portal, Property {N}: {property_text}`
- Submissions are immutable by design — no UPDATE/DELETE routes or service methods exist for `Enrollment`
- The refresh token (8-hour HTTP-only cookie) enforces the inactivity window from Requirement 2.5
- Geographic fields are stored as strings on both `User` and `Enrollment` to preserve historical accuracy after admin edits
