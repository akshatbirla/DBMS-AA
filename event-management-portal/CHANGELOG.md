# Changelog

All notable changes to EventSphere are documented in this file.

## [1.1.0] – 2026-12-11

### Added
- **Email Service (`nodemailer`):** Added `server/src/services/emailService.js` for password reset emails, registration confirmation emails, and cancellation emails.
- **Google OAuth:** Added `POST /api/auth/google` using `google-auth-library` and `<GoogleSignInButton />` on Login and Register pages using `@react-oauth/google`.
- **Schema Update:** Added `google_id` and `avatar_url` to `users` and made `password_hash` nullable for Google OAuth accounts.

### Removed
- Removed all payment fields and UI (`registration_fee`, `payment_status`, `pending_payments`) across database schema, views, functions, seeds, backend API, and frontend components.

## [1.0.0] – 2026-12-11

### Added
- Complete React 18 + Vite 5 + Tailwind CSS 3.4 frontend with Light/Dark theme persistence, custom modals, Recharts analytics, and role-based dashboards (`admin`, `organizer`, `student`).
- Complete Node.js + Express.js 4.19 REST API using native parameterized SQL via `pg` (no ORM), JWT (24h) + bcryptjs (10 salt rounds) authentication, and role-based authorization middleware.
- Row-locked PostgreSQL registration transaction (`SELECT ... FOR UPDATE`) preventing overbooking, duplicate registrations, and expired-deadline registrations.
- Full event lifecycle management (`draft` -> `published` -> `registration_open` -> `registration_closed` -> `ongoing` -> `completed`, plus `cancelled`).
- Organizer assignment workflow (`event_organizers`), participant rosters, upsert-based attendance tracking (`ON CONFLICT (registration_id)`), and CSV export endpoints.
- Complete documentation suite (`PROJECT_MASTER.md`, `README.md`, `docs/*`) and Postman collection (`postman/EventSphere.postman_collection.json`).

### Database Changes
- Added `database/schema.sql` with 9 normalized tables (`users`, `categories`, `events`, `event_organizers`, `registrations`, `attendance`, `notifications`, `audit_logs`, `password_resets`) and 10 performance indexes.
- Added `database/views.sql` with 4 views (`event_registration_summary`, `participant_event_details`, `event_attendance_summary`, `monthly_registration_stats`).
- Added `database/functions.sql` with 3 functions (`get_available_seats`, `get_event_registration_stats`, `get_participants_for_event`).
- Added `database/triggers.sql` with 4 triggers (`updated_at` maintenance, `events` audit, `registrations` audit, registration notification).
- Added `database/seeds.sql` (13 users, 8 categories, 8 events, organizer assignments, 28 registrations, 5 attendance records) and `database/sample_queries.sql` (20 viva-ready SQL queries).
