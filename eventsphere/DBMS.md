# EventSphere — Easy-to-Read DBMS & SQL Guide (`DBMS.md`)

> **Made for quick reading & college DBMS practical/viva prep.**  
> Every module, every one of the **22 tables**, every key, every SQL command (DDL, DML, CRUD, ALTER, UPDATE, JOIN, Transactions/Sessions) is explained in simple, everyday English.

---

## 1. SQL Basics in Easy Words

### Keys (How rows are uniquely identified and connected)
- **Primary Key (PK):** The main ID card of a table. Every row has a unique PK, and it can never be `NULL` (empty). Example: `users.id`.
- **Candidate Key:** Any column (or group of columns) that *could* work as a Primary Key because it is unique for every row. Example: in `users`, both `id` and `email` are Candidate Keys.
- **Alternate Key:** A Candidate Key that was *not* picked as the Primary Key. Example: `users.email`, `events.slug`, `bookings.pass_code`.
- **Super Key:** Any combination of columns that uniquely identifies a row (even if it has extra columns). Every Candidate Key is a Super Key, and adding any extra column to it (like `(id, name)`) is still a Super Key.
- **Foreign Key (FK):** A column in one table that points to the Primary Key of another table, creating a link. Example: `events.venue_id` points to `venues.id`.
- **Composite Key:** A Primary Key made by combining 2 or more columns together. Example: `event_organizers(event_id, user_id)`.

### DDL vs DML vs CRUD
- **DDL (Data Definition Language):** Commands that build or change the *structure* of tables (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`).
- **DML (Data Manipulation Language):** Commands that work with the *data inside* tables (`INSERT`, `SELECT`, `UPDATE`, `DELETE`).
- **CRUD:** The 4 basic operations every app does:
  - **C**reate = `INSERT`
  - **R**ead = `SELECT`
  - **U**pdate = `UPDATE`
  - **D**elete = `DELETE`

### Sessions & Transactions (ACID)
- A **Session** is a single connection between our Node.js backend and PostgreSQL.
- Inside a session, a **Transaction** groups multiple SQL commands into one all-or-nothing unit using `BEGIN` → SQL queries → `COMMIT` (save all) or `ROLLBACK` (undo all if anything fails).
- **Why it matters:** When a student buys a ticket, we lock the event row (`SELECT ... FOR UPDATE`), check free seats, create the order, create the pass, and reduce add-on stock. If any step fails, `ROLLBACK` undoes everything so no half-finished order is ever saved.

---

## 2. All 22 Tables Grouped by Module (Complete Reference)

### Module 1: Users & Organizers

#### Table 1: `users`
- **What it stores:** Every person in EventSphere (Admin, Organizers, Students). No password column because we use the top-right Person Switcher.
- **Primary Key:** `id`
- **Candidate Keys:** `id`, `email`
- **Alternate Key:** `email`
- **Super Keys:** `{id}`, `{email}`, `{id, email}`, `{id, name}`, etc.
- **Foreign Keys:** None.
- **CRUD + ALTER:**
  ```sql
  -- CREATE (Insert)
  INSERT INTO users (name, email, role, department) VALUES ('Riya Verma', 'riya@eventsphere.local', 'student', 'CSE');
  -- READ (Select)
  SELECT id, name, role FROM users WHERE role = 'organizer';
  -- UPDATE
  UPDATE users SET department = 'IT' WHERE email = 'riya@eventsphere.local';
  -- DELETE
  DELETE FROM users WHERE id = '10000000-0000-4000-8000-000000000013';
  -- ALTER (Add a new column example)
  ALTER TABLE users ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
  ```

#### Table 2: `organizers`
- **What it stores:** Public organizer profiles shown on event pages (e.g., "EventSphere Campus Crew").
- **Primary Key:** `id`
- **Candidate Keys:** `id`, `slug` | **Alternate Key:** `slug` | **Super Keys:** `{id}`, `{slug}`, `{id, name}` | **Foreign Keys:** None.
- **CRUD:** `INSERT INTO organizers (name, slug, bio) VALUES (...);` / `SELECT * FROM organizers WHERE slug = 'eventsphere-campus';` / `UPDATE organizers SET bio = '...' WHERE id = $1;` / `DELETE FROM organizers WHERE id = $1;`

---

### Module 2: Venues, Categories & Events

#### Table 3: `venues`
- **What it stores:** Campus halls, auditoriums, and online meeting links.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, name}` | **Foreign Keys:** None.
- **CRUD + ALTER:** `ALTER TABLE venues ADD COLUMN IF NOT EXISTS floor VARCHAR(40);`

#### Table 4: `categories`
- **What it stores:** Event categories (Hackathon, Cultural, Sports, Workshop, etc.).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `name` | **Alternate Key:** `name` | **Super Keys:** `{id}`, `{name}` | **Foreign Keys:** None.

#### Table 5: `events`
- **What it stores:** Core event details, shared capacity ceiling, status (`draft` → `published` → `registration_open` → `registration_closed` → `ongoing` → `completed` / `cancelled`).
- **Primary Key:** `id`
- **Candidate Keys:** `id`, `slug` | **Alternate Key:** `slug` | **Super Keys:** `{id}`, `{slug}`, `{id, title}`
- **Foreign Keys:**
  - `organizer_id` → `organizers(id)` (`ON DELETE RESTRICT`)
  - `category_id` → `categories(id)` (`ON DELETE RESTRICT`)
  - `venue_id` → `venues(id)` (`ON DELETE RESTRICT`)
  - `created_by` → `users(id)` (`ON DELETE SET NULL`)
- **CRUD:**
  ```sql
  SELECT e.title, c.name AS category, v.name AS venue
  FROM events e
  INNER JOIN categories c ON c.id = e.category_id
  INNER JOIN venues v ON v.id = e.venue_id
  WHERE e.status <> 'draft';
  ```

#### Table 6: `event_dates`
- **What it stores:** Date/time slots for each event (1 row = single-day; 2+ rows = multi-date event).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, event_id}`
- **Foreign Keys:** `event_id` → `events(id)` (`ON DELETE CASCADE` — deleting an event deletes its dates).

#### Table 7: `event_organizers`
- **What it stores:** Which organizer users are assigned to manage which events (Many-to-Many bridge table).
- **Primary Key (Composite):** `(event_id, user_id)` — prevents assigning the same organizer twice to one event.
- **Candidate Keys:** `(event_id, user_id)` | **Super Keys:** `{event_id, user_id}`, `{event_id, user_id, assigned_at}`
- **Foreign Keys:** `event_id` → `events(id)` (`CASCADE`), `user_id` → `users(id)` (`CASCADE`).

---

### Module 3: Ticketing, Add-ons, Promo Codes & Questions

#### Table 8: `ticket_types`
- **What it stores:** Free, paid, donation, tiered (Early Bird/VIP), and hidden ticket types per event.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, event_id}`
- **Foreign Keys:** `event_id` → `events(id)` (`ON DELETE CASCADE`).

#### Table 9: `addons`
- **What it stores:** Optional merchandise/extras (T-shirt, Food Coupon, Workshop Kit) with live `stock`.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, name}`
- **Foreign Keys:** `event_id` → `events(id)` (`ON DELETE CASCADE`).

#### Table 10: `promo_codes`
- **What it stores:** Discount codes (`percent` or `flat`), usage limits, expiry, and `unlocks_hidden` flag.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(event_id, code)` (Composite) | **Alternate Key:** `(event_id, code)`
- **Foreign Keys:** `event_id` → `events(id)` (`ON DELETE CASCADE`).

#### Table 11: `registration_questions`
- **What it stores:** Custom checkout questions (`text`, `single_choice`, `yes_no`) per event.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, event_id}`
- **Foreign Keys:** `event_id` → `events(id)` (`ON DELETE CASCADE`).

---

### Module 4: Orders, Bookings & Answers (Checkout Core)

#### Table 12: `orders`
- **What it stores:** Financial summary of a checkout (subtotal, discount, tax, total, `pay_state`).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, user_id}`
- **Foreign Keys:** `user_id` → `users(id)` (`RESTRICT`), `event_id` → `events(id)` (`RESTRICT`), `promo_id` → `promo_codes(id)` (`SET NULL`).

#### Table 13: `order_items`
- **What it stores:** Line items inside an order (which ticket type, quantity, unit price).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, order_id}`
- **Foreign Keys:** `order_id` → `orders(id)` (`CASCADE`), `ticket_type_id` → `ticket_types(id)` (`RESTRICT`).

#### Table 14: `bookings`
- **What it stores:** Individual attendee passes (`ES-XXXXXX`) and status (`booked`, `cancelled`, `attended`, `absent`).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `pass_code` | **Alternate Key:** `pass_code`
- **Foreign Keys:** `order_id` → `orders(id)` (`SET NULL`), `user_id` → `users(id)` (`RESTRICT`), `event_id` → `events(id)` (`CASCADE`), `ticket_type_id` → `ticket_types(id)` (`RESTRICT`).
- **Special Index:** Partial unique index on `(user_id, event_id, ticket_type_id) WHERE state <> 'cancelled'` prevents duplicate active passes.

#### Table 15: `booking_addons`
- **What it stores:** Which add-ons were bought with a booking.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `booking_id` → `bookings(id)` (`CASCADE`), `addon_id` → `addons(id)` (`RESTRICT`).

#### Table 16: `registration_answers`
- **What it stores:** Student's answers to custom event questions.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(booking_id, question_id)` | **Alternate Key:** `(booking_id, question_id)`
- **Foreign Keys:** `booking_id` → `bookings(id)` (`CASCADE`), `question_id` → `registration_questions(id)` (`CASCADE`).

---

### Module 5: Waitlist, Door Check-In & Refunds

#### Table 17: `waitlist_entries`
- **What it stores:** FIFO queue of students waiting for sold-out events (`waiting` → `offered` → `converted`).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `user_id` (`CASCADE`), `event_id` (`CASCADE`), `ticket_type_id` (`CASCADE`).

#### Table 18: `checkins`
- **What it stores:** Door scan status (`in` / `out`) and timestamps.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `booking_id` (1:1 with `bookings`) | **Alternate Key:** `booking_id`
- **Foreign Keys:** `booking_id` → `bookings(id)` (`CASCADE`), `event_id` → `events(id)` (`CASCADE`), `checked_by` → `users(id)` (`SET NULL`).

#### Table 19: `refunds`
- **What it stores:** Audit log of full or partial refunds issued by Admin.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `order_id` → `orders(id)` (`CASCADE`), `created_by` → `users(id)` (`SET NULL`).

---

### Module 6: Alerts, Audit Log & Settings

#### Table 20: `alerts`
- **What it stores:** In-app notification bell messages for each user (booking confirmations, waitlist offers, organizer broadcasts).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `user_id` → `users(id)` (`CASCADE`), `related_event_id` → `events(id)` (`SET NULL`).

#### Table 21: `activity_log`
- **What it stores:** Automatic audit trail of events and bookings written by database triggers.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `user_id` → `users(id)` (`SET NULL`).

#### Table 22: `settings`
- **What it stores:** Portal-wide key-value settings (`app_name`, `tax_percent`).
- **Primary Key (Natural Key):** `key` | **Candidate Keys:** `key` | **Foreign Keys:** None.

---

## 3. SQL Joins Explained Simply

- **INNER JOIN:** Returns only rows that match in *both* tables. Used in `guest_event_details` to join `bookings` with `users`, `events`, and `ticket_types`.
- **LEFT JOIN:** Returns *all* rows from the left table even if there is no match on the right. Used in `event_booking_summary` so events with `0` bookings still show up with `booked_count = 0`.
- **RIGHT JOIN:** Opposite of LEFT JOIN (keeps all rows from the right table).
- **FULL OUTER JOIN:** Keeps all rows from both tables, filling `NULL` where there is no match.
- **SELF JOIN:** Joining a table to itself (e.g., comparing two events in the same category: `SELECT a.title, b.title FROM events a JOIN events b ON a.category_id = b.category_id AND a.id < b.id;`).

---

## 4. Views, Functions, Triggers & Indexes Summary

- **7 Views (`database/views.sql`):** Saved virtual tables (`event_booking_summary`, `guest_event_details`, `event_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`).
- **5 Functions (`database/functions.sql`):** Reusable SQL logic (`get_free_seats`, `get_ticket_remaining`, `validate_promo`, `get_event_booking_stats`, `get_guests_for_event`).
- **6 Triggers (`database/triggers.sql`):** Automatic actions on `INSERT`/`UPDATE` (`refresh_updated_at`, `log_event_changes`, `log_booking_changes`, `alert_on_booking`, `increment_promo_usage`, `alert_on_waitlist_offer`).
- **20 Indexes (`database/schema.sql`):** Speed up searches, filters, and enforce unique active bookings.
