# Requirements Document

## Introduction

The NIMC Ward Enrollment Portal is a SaaS web application for the National Identity Management Commission (NIMC) to digitize and centralize daily ward enrollment reporting. Field Enrollment Personnel (FEPs) submit daily enrollment figures from their assigned wards via a user dashboard, while administrators monitor enrollment progress across Territorial Districts (TDs), states, Local Government Areas (LGAs), and wards through a centralized admin dashboard. The system mirrors the existing Excel-based reporting structure (TD Summary and FEP Ward Enrollment Template).

## Glossary

- **Portal**: The NIMC Ward Enrollment SaaS web application
- **Admin**: A NIMC staff member with elevated privileges to view all enrollment data, manage users, and generate reports
- **FEP**: Field Enrollment Personnel — a field agent who performs identity enrollment at a ward level and submits daily figures
- **TD**: Territorial District — a top-level geographic grouping (TD1 through TD6) used to aggregate enrollment data
- **State**: A Nigerian state, grouped under a TD
- **LGA**: Local Government Area — a subdivision of a state
- **Ward**: The lowest geographic unit of enrollment, belonging to an LGA
- **Device_ID**: A unique identifier assigned to the enrollment device used by an FEP at a ward
- **Enrollment_Figure**: The count of individuals enrolled by an FEP on a given date
- **Submission**: A daily enrollment report submitted by an FEP containing enrollment figures and any issues or complaints
- **TD_Summary**: An aggregated view of total enrollment counts per TD
- **Auth_Service**: The component responsible for user registration, login, and session management
- **Enrollment_Service**: The component responsible for storing and retrieving enrollment submissions
- **Report_Service**: The component responsible for generating aggregated enrollment reports

---

## Requirements

### Requirement 1: User Registration

**User Story:** As an FEP, I want to register an account with my Device ID, so that I can be uniquely identified and linked to my assigned ward enrollment device.

#### Acceptance Criteria

1. THE Auth_Service SHALL provide a registration form collecting: full name, email address, password, state, LGA, ward, TD assignment, and Device ID.
2. WHEN a user submits the registration form, THE Auth_Service SHALL validate that all required fields are present and non-empty.
3. WHEN a user submits a registration form with an email address already registered, THE Auth_Service SHALL reject the submission and return an error message indicating the email is already in use.
4. WHEN a user submits a registration form with a Device ID already registered, THE Auth_Service SHALL reject the submission and return an error message indicating the Device ID is already assigned.
5. WHEN a valid registration form is submitted, THE Auth_Service SHALL create a new FEP account with a status of "pending approval".
6. WHEN a new FEP account is created, THE Auth_Service SHALL notify the Admin of the pending registration.

---

### Requirement 2: User Authentication

**User Story:** As a registered user (FEP or Admin), I want to log in securely, so that I can access my dashboard.

#### Acceptance Criteria

1. THE Auth_Service SHALL provide a login form accepting email address and password.
2. WHEN a user submits valid credentials, THE Auth_Service SHALL create an authenticated session and redirect the user to their role-appropriate dashboard.
3. WHEN a user submits invalid credentials, THE Auth_Service SHALL reject the login and return a generic error message without revealing which field is incorrect.
4. WHILE a user session is active, THE Portal SHALL maintain authentication state across page navigations.
5. WHEN a user session exceeds 8 hours of inactivity, THE Auth_Service SHALL invalidate the session and require re-authentication.
6. WHEN an unauthenticated user attempts to access a protected page, THE Auth_Service SHALL redirect the user to the login page.

---

### Requirement 3: Admin User Management

**User Story:** As an Admin, I want to approve, manage, and deactivate FEP accounts, so that only authorized personnel can submit enrollment data.

#### Acceptance Criteria

1. THE Admin SHALL be presented with a list of all FEP accounts and their statuses (pending, active, deactivated).
2. WHEN an Admin approves a pending FEP account, THE Auth_Service SHALL update the account status to "active" and notify the FEP via email.
3. WHEN an Admin deactivates an active FEP account, THE Auth_Service SHALL update the account status to "deactivated" and prevent the FEP from logging in.
4. WHILE an FEP account has "pending" status, THE Auth_Service SHALL prevent the FEP from accessing the user dashboard.
5. THE Admin SHALL be able to view and edit the TD, state, LGA, ward, and Device ID assigned to any FEP account.

---

### Requirement 4: Daily Enrollment Submission

**User Story:** As an FEP, I want to submit my daily enrollment figures for my assigned ward, so that NIMC can track enrollment progress in real time.

#### Acceptance Criteria

1. THE Enrollment_Service SHALL provide a submission form pre-populated with the FEP's assigned state, LGA, ward, TD, and Device ID.
2. WHEN an FEP submits a daily enrollment form, THE Enrollment_Service SHALL require: submission date, enrollment figure (non-negative integer), and optionally an issues/complaints field.
3. WHEN an FEP submits an enrollment figure that is not a non-negative integer, THE Enrollment_Service SHALL reject the submission and return a validation error.
4. WHEN an FEP submits a valid daily enrollment form, THE Enrollment_Service SHALL store the submission linked to the FEP's account, ward, LGA, state, TD, Device ID, and submission date.
5. WHEN an FEP attempts to submit a second enrollment record for the same ward and date, THE Enrollment_Service SHALL reject the duplicate and return an error indicating a record for that date already exists.
6. WHILE an FEP is logged in, THE Enrollment_Service SHALL display the FEP's submission history in reverse chronological order.

---

### Requirement 5: FEP Dashboard

**User Story:** As an FEP, I want a personal dashboard showing my submission history and cumulative totals, so that I can track my own enrollment progress.

#### Acceptance Criteria

1. THE Portal SHALL display the FEP's assigned ward, LGA, state, TD, and Device ID on the dashboard.
2. THE Enrollment_Service SHALL display the FEP's total cumulative enrollment figure across all submissions.
3. WHEN an FEP views the dashboard, THE Enrollment_Service SHALL display a paginated table of past submissions showing: date, enrollment figure, and issues/complaints.
4. THE Portal SHALL provide a clearly accessible action to navigate to the daily enrollment submission form from the FEP dashboard.

---

### Requirement 6: Admin Enrollment Dashboard

**User Story:** As an Admin, I want a dashboard showing enrollment data aggregated by TD, state, LGA, and ward, so that I can monitor progress across the entire program.

#### Acceptance Criteria

1. THE Report_Service SHALL display a TD Summary table showing total enrollment figures per TD (TD1 through TD6) and a grand total.
2. WHEN an Admin selects a TD, THE Report_Service SHALL display a breakdown of enrollment figures by state within that TD.
3. WHEN an Admin selects a state, THE Report_Service SHALL display a breakdown of enrollment figures by LGA within that state.
4. WHEN an Admin selects an LGA, THE Report_Service SHALL display a breakdown of enrollment figures by ward within that LGA.
5. THE Report_Service SHALL display the total grand enrollment figure across all TDs on the admin dashboard.
6. WHEN new enrollment submissions are stored, THE Report_Service SHALL reflect updated aggregated totals within 60 seconds.

---

### Requirement 7: Admin Enrollment Reports and Export

**User Story:** As an Admin, I want to filter and export enrollment data, so that I can produce reports for stakeholders.

#### Acceptance Criteria

1. THE Report_Service SHALL allow an Admin to filter enrollment data by: TD, state, LGA, ward, date range, and FEP name.
2. WHEN an Admin applies filters, THE Report_Service SHALL display only the enrollment submissions matching all selected filter criteria.
3. WHEN an Admin exports a filtered report, THE Report_Service SHALL generate a downloadable file in CSV format containing: S/No, FEP name, state, LGA, ward, Device ID, date, enrollment figure, and issues/complaints.
4. WHEN an Admin exports a TD Summary report, THE Report_Service SHALL generate a downloadable file in CSV format matching the TD Summary structure (TD, total enrollment, grand total).
5. IF no enrollment submissions match the applied filters, THEN THE Report_Service SHALL display an empty state message and disable the export action.

---

### Requirement 8: Data Integrity and Audit

**User Story:** As an Admin, I want all enrollment submissions to be traceable and tamper-evident, so that the integrity of reported data can be verified.

#### Acceptance Criteria

1. THE Enrollment_Service SHALL record a timestamp for every submission at the time of server receipt.
2. THE Enrollment_Service SHALL store the authenticated FEP's account ID with every submission record.
3. WHEN an Admin views a submission record, THE Portal SHALL display the submission timestamp, FEP name, and Device ID.
4. IF an FEP attempts to modify a previously submitted enrollment record, THEN THE Enrollment_Service SHALL reject the modification and return an error indicating submissions are immutable after creation.

---

### Requirement 9: Role-Based Access Control

**User Story:** As a system operator, I want role-based access enforced on all routes, so that FEPs cannot access admin functionality and admins have full visibility.

#### Acceptance Criteria

1. THE Auth_Service SHALL assign each account exactly one role: "admin" or "fep".
2. WHEN a user with the "fep" role attempts to access any admin route, THE Auth_Service SHALL deny access and return an authorization error.
3. WHEN a user with the "admin" role accesses the portal, THE Auth_Service SHALL grant access to all admin routes and all FEP submission data.
4. THE Portal SHALL render navigation and UI elements appropriate to the authenticated user's role only.
