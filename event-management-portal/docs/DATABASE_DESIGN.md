# EventSphere — Database Design & Normalization

## 1. Overview
EventSphere uses PostgreSQL 15+ with UUID primary keys (`gen_random_uuid()`), `TIMESTAMPTZ` for all timestamps, `NUMERIC(10,2)` for monetary fees, and native SQL executed via the `pg` driver.

## 2. Tables & Relationships
- **users** (1:N with `events`, `registrations`, `notifications`, `audit_logs`, `password_resets`, `event_organizers`)
- **categories** (1:N with `events`, `ON DELETE RESTRICT`)
- **events** (M:1 with `categories`, M:1 with `users`)
- **event_organizers** (M:N junction between `events` and `users` with `UNIQUE(event_id, organizer_id)`)
- **registrations** (M:N junction between `users` and `events` with `UNIQUE(user_id, event_id)`)
- **attendance** (1:1 with `registrations` enforced via `UNIQUE(registration_id)`)
- **notifications** (M:1 with `users`)
- **audit_logs** (M:1 with `users`)
- **password_resets** (M:1 with `users`)

## 3. Normalization Proof (1NF, 2NF, 3NF)

### First Normal Form (1NF)
- Every table has a single-column primary key (`id UUID`).
- Every attribute holds atomic values (no comma-separated lists or repeating groups). For example, `users.phone` stores one phone number, `events.category_id` references a single category, and `event_organizers` decomposes multi-organizer assignments into individual rows.

### Second Normal Form (2NF)
- All tables are in 1NF, and every non-key attribute depends on the entire primary key.
- In `registrations`, `registration_date`, `registration_status`, and `payment_status` depend on the full `(user_id, event_id)` relationship (or `id`), not on `user_id` alone or `event_id` alone. Event title and user name are NOT duplicated in `registrations`.

### Third Normal Form (3NF)
- No transitive dependencies exist (`non-key -> non-key`).
- Category name, description, and color live exclusively in `categories` — not repeated in `events`.
- User full name, email, and department live exclusively in `users` — not repeated in `registrations` or `attendance`.

### Functional Dependencies
- `users.id -> full_name, email, phone, password_hash, organization, department, academic_year, role, is_active`
- `categories.id -> category_name, description, color`
- `events.id -> title, description, category_id, event_date, start_time, end_time, venue, max_participants, registration_deadline, registration_fee, status, created_by`
- `(user_id, event_id) -> registration_id, registration_date, registration_status, payment_status`
- `registration_id -> attendance_id, attendance_status, marked_by, marked_at`
