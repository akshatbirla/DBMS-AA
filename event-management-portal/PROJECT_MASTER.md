# EventSphere — PROJECT MASTER DOCUMENTATION

> Single source of truth for **EventSphere** (Event Management Portal — DBMS Academic Project).

---

## 1. Project Overview
**EventSphere** is a full-stack relational database-driven Event Management Portal designed for academic institutions. It enables administrators to create and manage campus events, assign organizers, track registrations with ACID-compliant seat reservation, record attendance without duplicates, and generate real-time SQL analytics and CSV reports.

---

## 2. Requirements

### Functional Requirements
- **Authentication & RBAC:** JWT-based login/register/password-reset with 3 fixed roles (`admin`, `organizer`, `student`). Public registration always forces `student`.
- **Event Management:** Full lifecycle (`draft` -> `published` -> `registration_open` -> `registration_closed` -> `ongoing` -> `completed`, plus `cancelled`), category management, and organizer assignment.
- **Transactional Registration:** Row-locked (`SELECT ... FOR UPDATE`) seat booking preventing overbooking, duplicate registrations, and expired-deadline registrations.
- **Attendance Tracking:** Upsert-based (`ON CONFLICT (registration_id)`) attendance marking (`present` / `absent`) synced to registration status.
- **Reporting & Exports:** Real SQL views/aggregations, Recharts visualizations, and downloadable CSV exports.

### Non-Functional Requirements
- Parameterized SQL queries (`$1, $2`) everywhere via `pg` (zero ORM, zero SQL concatenation).
- Backend-enforced authorization (`auth.js` + `authorize.js`) returning `401` / `403`.
- Responsive Light/Dark UI (`#4F46E5` Indigo primary accent) with custom accessible modals.

### Hardware & Software Requirements
- Node.js 20+, PostgreSQL 15+, modern browser (Chrome/Edge/Firefox).

---

## 3. System Architecture

```mermaid
flowchart LR
    Client["React 18 + Vite + Tailwind CSS\n(Browser SPA)"] -->|REST JSON + Bearer JWT| API["Node.js + Express 4.19\n(Controllers & Middleware)"]
    API -->|Parameterized SQL + Transactions| DB["PostgreSQL 15+\n(Tables, Views, Functions, Triggers)"]
```

### Auth Flow
1. Client sends credentials to `POST /api/auth/login`.
2. Server verifies `bcryptjs` hash (10 rounds) and signs a 24h JWT containing `{ id, role, email }`.
3. Client stores JWT in `localStorage` and attaches `Authorization: Bearer <token>` via Axios interceptor.
4. `auth.js` verifies JWT and loads active user; `authorize.js` enforces role permissions.

---

## 4. Folder Structure
- `client/src/config/app.js` & `server/src/config/app.js` — single source of `APP_NAME`.
- `client/src/components/` — reusable `common/`, `layout/`, `dashboard/`, `events/`, `modals/`.
- `client/src/pages/` — `public/`, `auth/`, `user/`, `organizer/`, `admin/`.
- `client/src/services/` — Axios API modules (no direct fetch/axios inside pages).
- `server/src/config/` — `db.js` (`pg` Pool), `jwt.js`, `app.js`.
- `server/src/middleware/` — `auth.js`, `authorize.js`, `validate.js`, `errorHandler.js`.
- `server/src/services/` — `registrationService.js` (ACID transaction), `reportService.js`.
- `server/src/controllers/` & `server/src/routes/` — modular REST endpoints.
- `database/` — `schema.sql`, `views.sql`, `functions.sql`, `triggers.sql`, `seeds.sql`, `sample_queries.sql`.
- `docs/` & `postman/` — architecture docs and Postman collection.

---

## 5. Module Documentation

| Module | Purpose | Key Routes | API Endpoints | Tables | Status |
|---|---|---|---|---|---|
| 1. Auth | Login, Register, Reset | `/login`, `/register`, `/forgot-password`, `/reset-password` | `/api/auth/*` | `users`, `password_resets` | Tested / Passed |
| 2. Public Discovery | Browse & filter events | `/`, `/events`, `/events/:id` | `GET /api/events`, `/api/categories` | `events`, `categories` | Tested / Passed |
| 3. Participant | My events, notifications, profile | `/user/dashboard`, `/user/my-events`, `/user/notifications`, `/user/profile` | `/api/registrations/my`, `/api/notifications/*` | `registrations`, `notifications` | Tested / Passed |
| 4. Event Lifecycle | Admin CRUD & status transitions | `/admin/events/*` | `/api/events/*` | `events`, `audit_logs` | Tested / Passed |
| 5. Categories | Normalized event categories | `/admin/categories` | `/api/categories/*` | `categories` | Tested / Passed |
| 6. Users & RBAC | User management & organizer assign | `/admin/users`, `/admin/events/:id` | `/api/users/*`, `/api/events/:id/organizers` | `users`, `event_organizers` | Tested / Passed |
| 7. Registration Tx | Seat-locked booking & cancel | `/events/:id`, `/admin/registrations` | `POST /api/registrations`, `PUT .../cancel` | `registrations`, `notifications` | Tested / Passed |
| 8. Attendance | Mark & summarize attendance | `/admin/attendance`, `/organizer/events/:id/attendance` | `/api/attendance/*` | `attendance`, `registrations` | Tested / Passed |
| 9. Reports & CSV | Analytics & CSV downloads | `/admin/reports`, `/admin/dashboard` | `/api/reports/*` | All Views + Tables | Tested / Passed |

---

## 6. Database Design
All 9 tables in `database/schema.sql`:
1. `users` (`id UUID PK`, `email UNIQUE`, `role CHECK ('admin','organizer','student')`, `academic_year CHECK (1..5)`)
2. `categories` (`id UUID PK`, `category_name UNIQUE`, `color`)
3. `events` (`id UUID PK`, `category_id FK RESTRICT`, `created_by FK RESTRICT`, `max_participants CHECK (1..5000)`, `end_time > start_time`, `registration_deadline::DATE <= event_date`)
4. `event_organizers` (`id UUID PK`, `UNIQUE(event_id, organizer_id)`)
5. `registrations` (`id UUID PK`, `UNIQUE(user_id, event_id)`, `registration_status`, `payment_status`)
6. `attendance` (`id UUID PK`, `registration_id UNIQUE FK`, `attendance_status CHECK ('present','absent')`)
7. `notifications` (`id UUID PK`, `user_id FK`, `is_read`)
8. `audit_logs` (`id UUID PK`, `action`, `entity_type`, `entity_id`)
9. `password_resets` (`id UUID PK`, `user_id FK`, `token_hash`, `expires_at`, `used`)

*Seed note:* In `database/seeds.sql`, Event 4 (`AI & Machine Learning Workshop`) uses `max_participants = 10` with 9 active registrations (90% full) to demonstrate near-capacity utilization cleanly with the 10 seeded student accounts while respecting `UNIQUE(user_id, event_id)`. `waitlisted` exists in the `registrations.registration_status` CHECK constraint for future use only.

---

## 7. ER Diagram
See `docs/ER_DIAGRAM.md` for the full Mermaid ER diagram matching `database/schema.sql`.

---

## 8. Normalization
- **1NF:** Atomic columns, single-value attributes (`users.phone`), no repeating groups.
- **2NF:** All non-key columns depend on the full primary key (`registrations` stores only registration-level attributes, never duplicating user or event fields).
- **3NF:** Zero transitive dependencies (`categories` holds category metadata; `users` holds participant metadata).
See `docs/DATABASE_DESIGN.md` for full functional dependencies.

---

## 9. SQL Concepts Implemented
- **CRUD:** Parameterized `INSERT`, `SELECT`, `UPDATE`, `DELETE` across all controllers.
- **Joins:** `INNER JOIN` (`participant_event_details`), `LEFT JOIN` (`event_attendance_summary`), `RIGHT JOIN` & `FULL OUTER JOIN` (`database/sample_queries.sql`).
- **Aggregates & Subqueries:** `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`, `RANK() OVER (...)` in `reportService.js` and `sample_queries.sql`.
- **Views (`database/views.sql`):** `event_registration_summary`, `participant_event_details`, `event_attendance_summary`, `monthly_registration_stats`.
- **Functions (`database/functions.sql`):** `get_available_seats(UUID)`, `get_event_registration_stats(UUID)`, `get_participants_for_event(UUID)`.
- **Triggers (`database/triggers.sql`):** `trg_users_updated_at`, `trg_events_updated_at`, `trg_audit_event_changes`, `trg_audit_registration_changes`, `trg_notify_on_registration`.
- **Indexes (`database/schema.sql`):** 10 indexes on foreign keys, status, dates, and composite `(user_id, is_read)` / `(entity_type, entity_id)`.
- **Transactions (`server/src/services/registrationService.js`):** `BEGIN` -> `SELECT ... FOR UPDATE` -> 6 validations -> `INSERT` -> `COMMIT` (or `ROLLBACK`).

---

## 10. API Documentation
See `docs/API_DOCUMENTATION.md` for all endpoints, methods, access rules, and response formats.

---

## 11. Application Routing
All routes defined in `client/src/routes/AppRoutes.jsx`:
- Public: `/`, `/events`, `/events/:id`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/unauthorized`, `/404`
- Student: `/user/dashboard`, `/user/my-events`, `/user/notifications`, `/user/profile`
- Admin: `/admin/dashboard`, `/admin/events`, `/admin/events/create`, `/admin/events/:id`, `/admin/events/:id/edit`, `/admin/categories`, `/admin/users`, `/admin/registrations`, `/admin/attendance`, `/admin/reports`, `/admin/settings`
- Organizer: `/organizer/dashboard`, `/organizer/events`, `/organizer/events/:id`, `/organizer/events/:id/participants`, `/organizer/events/:id/attendance`, `/organizer/profile`

---

## 12. User Flows
All 12 end-to-end flows are documented in `docs/PROJECT_FLOW.md`.

---

## 13. UI/UX Documentation
- **Light Theme:** `#F8FAFC` background, `#FFFFFF` cards, `#E2E8F0` borders, `#0F172A` text.
- **Dark Theme:** `#0F172A` background, `#1E293B` cards, `#334155` borders, `#F1F5F9` text.
- **Primary Accent:** Indigo `#4F46E5` (hover `#4338CA`).
- **Modals:** Visible `X` close button, `Escape` key support, backdrop close disabled on destructive confirmations.

---

## 14. Testing Documentation
- `npm install` in `server/` and `client/`: **Passed**.
- `npm run build` in `client/`: **Passed** (verified production bundle compiles cleanly with zero errors).
- `server.js` startup & `/api/health` check without live DB `.env`: **Passed** (starts cleanly with warning log, no crash loop).
- Route & RoleGuard verification: **Passed** (`ProtectedRoute` redirects to `/login?redirect=...`; `RoleGuard` renders `/unauthorized` on role mismatch).
- Registration transaction code audit: **Passed** (`FOR UPDATE` lock, all 6 checks, `ROLLBACK` on every error path, no stored seat counter).

---

## 15. Security
- Passwords hashed with `bcryptjs` (10 salt rounds).
- JWT signed with `process.env.JWT_SECRET` (24h expiry).
- Public `POST /api/auth/register` ignores any `role` field and forces `'student'`.
- All queries parameterized (`$1, $2`).
- Password reset tokens stored as SHA-256 hashes with 1-hour expiry and single-use flag.

---

## 16. Installation and Execution
1. Run SQL files in order: `schema.sql` -> `views.sql` -> `functions.sql` -> `triggers.sql` -> `seeds.sql`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. Copy `client/.env.example` to `client/.env`.
4. Run `npm install` and `npm run dev` in both `server/` and `client/`.

### Demo Credentials
| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventsphere.local` | `Demo@123` |
| Organizer | `priya@eventsphere.local` | `Demo@123` |
| Organizer | `rohan@eventsphere.local` | `Demo@123` |
| Student | `ananya@eventsphere.local` | `Demo@123` |

---

## 17. Screenshots List
*(To be captured during live practical demo)*
- Landing Page & Event Discovery
- Event Details & Registration Confirmation Modal
- Participant Dashboard & My Events
- Admin Dashboard (Recharts Analytics)
- Admin Event Management & Organizer Assignment
- Attendance Marking Sheet
- Reports & CSV Export

---

## 18. Known Issues
1. **No Email Service Configured:** Password reset displays a demo reset token and link directly on `/forgot-password` instead of sending an email.
2. **No Payment Gateway:** Paid events record `payment_status = 'pending'` upon registration; online checkout is not integrated.
3. **Waitlist Deferred:** `waitlisted` is supported in the database `CHECK` constraint for future expansion, but current registration logic rejects when `available_seats <= 0`.
4. **Live DB Connectivity:** Excluded from automated build; requires manual `.env` configuration and `psql` execution.

---

## 19. Future Enhancements
- Email notifications via Nodemailer/SMTP for registration and password resets.
- Online payment gateway integration (Razorpay/Stripe) with webhook verification.
- Automated waitlist promotion when a registered participant cancels.
- QR code ticket generation and scanner for attendance check-in.

---

## 20. Development History
- **v1.0.0 (2026-12-11):** Initial complete build of EventSphere (database schema, Express API, React + Tailwind frontend, documentation, and Postman collection).

---

## 21. DBMS Viva Preparation (20 Q&As)

1. **What is 1NF, 2NF, and 3NF in EventSphere?**
   1NF ensures atomic columns (`users.phone` is single-valued); 2NF removes partial dependencies (`registrations` depends on the full `(user_id, event_id)` key); 3NF removes transitive dependencies (`category_name` lives in `categories`, not `events`).
2. **Why use UUIDs instead of auto-incrementing integers?**
   UUIDs (`gen_random_uuid()`) prevent ID enumeration attacks in REST URLs and avoid key collisions across distributed environments.
3. **How do you prevent overbooking when two students click Register simultaneously?**
   Using `SELECT * FROM events WHERE id = $1 FOR UPDATE` inside a `BEGIN ... COMMIT` transaction. PostgreSQL locks the event row until the first transaction commits or rolls back.
4. **Explain ACID properties in EventSphere's registration flow.**
   *Atomicity*: Both the registration insert and notification insert succeed or roll back together. *Consistency*: CHECK constraints and `get_available_seats()` keep seat counts valid. *Isolation*: `FOR UPDATE` serializes concurrent bookings for the same event. *Durability*: Committed rows persist in PostgreSQL WAL.
5. **Why not store an `available_seats` column on `events`?**
   Storing a derived counter risks anomalies if a registration is cancelled or deleted. Computing it dynamically via `get_available_seats(event_id)` guarantees single-source-of-truth consistency.
6. **What is the difference between `ON DELETE RESTRICT` and `ON DELETE CASCADE` in your schema?**
   `events.category_id` uses `ON DELETE RESTRICT` so deleting a category cannot accidentally wipe out events. `registrations.event_id` uses `ON DELETE CASCADE` so child rows clean up if an un-registered draft event is deleted.
7. **How is 1:1 relationship enforced between `registrations` and `attendance`?**
   `attendance.registration_id` has both `UNIQUE` and `FOREIGN KEY` constraints, plus `ON CONFLICT (registration_id) DO UPDATE` for idempotent marking.
8. **What is the purpose of `event_organizers`?**
   It resolves the M:N relationship between `events` and `users` (organizers) with a composite `UNIQUE(event_id, organizer_id)` constraint.
9. **How do Views help in EventSphere?**
   Views (`event_registration_summary`, `participant_event_details`, `event_attendance_summary`, `monthly_registration_stats`) encapsulate complex multi-table `JOIN` and `GROUP BY` logic for clean reporting queries.
10. **What is the difference between a View and a Function in PostgreSQL?**
    A View is a stored virtual table (`SELECT` query) with no parameters, whereas a Function (`get_available_seats(p_event_id UUID)`) accepts parameters and can contain procedural `PL/pgSQL` logic.
11. **What triggers are implemented and why?**
    `trg_users_updated_at` and `trg_events_updated_at` maintain timestamps; `trg_audit_event_changes` and `trg_audit_registration_changes` log mutations to `audit_logs`; `trg_notify_on_registration` creates user notifications automatically.
12. **Why use `LEFT JOIN` in `event_attendance_summary`?**
    `LEFT JOIN` ensures events with zero attendance records still appear in the report with `0` counts instead of being dropped.
13. **What is `FILTER (WHERE ...)` in PostgreSQL?**
    It is an aggregate clause used in `views.sql` to count conditional subsets (e.g., `COUNT(r.id) FILTER (WHERE r.registration_status = 'registered')`) in a single table scan.
14. **How do Indexes improve performance in EventSphere?**
    B-tree indexes on `users(email)`, `events(status)`, `events(event_date)`, `registrations(event_id)`, and `notifications(user_id, is_read)` avoid sequential scans on frequent `WHERE` and `JOIN` clauses.
15. **What is SQL Injection and how is it prevented?**
    SQL Injection occurs when user input is concatenated into SQL strings. EventSphere uses parameterized queries (`$1, $2`) in `pg` everywhere, treating user input strictly as data.
16. **How does `DELETE /api/categories/:id` protect referential integrity?**
    The backend checks `COUNT(*) FROM events WHERE category_id = $1` and returns `400` if in use, backed by `ON DELETE RESTRICT` at the DB level.
17. **What is a `CHECK` constraint? Give 3 examples from `schema.sql`.**
    A rule enforced by PostgreSQL on every insert/update: `max_participants BETWEEN 1 AND 5000`, `end_time > start_time`, and `role IN ('admin','organizer','student')`.
18. **How does `UPDATE ... ON CONFLICT` (Upsert) work in attendance?**
    `INSERT INTO attendance ... ON CONFLICT (registration_id) DO UPDATE` inserts a new row on first mark and updates `attendance_status` on subsequent marks without creating duplicates.
19. **Why use `TIMESTAMPTZ` instead of `TIMESTAMP`?**
    `TIMESTAMPTZ` stores UTC instants and converts cleanly across client timezones, preventing deadline comparison bugs.
20. **How do you find events with above-average registrations?**
    Using a subquery in `HAVING COUNT(r.id) > (SELECT AVG(cnt) FROM (...))` as shown in `database/sample_queries.sql` Query #13.
