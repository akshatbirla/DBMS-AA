# EventSphere — Database Design & DBMS Documentation

> **Single Source of Truth for the Database Layer**  
> **DBMS:** PostgreSQL 15+ (Supabase PostgreSQL compatible)  
> **Database Name:** `eventsphere_db`  
> **Driver:** Native `pg` (node-postgres) — zero ORM abstraction  
> **Tables:** 21 core tables + 1 utility table (`settings`)

---

## 1. Overview

EventSphere is a full-stack Campus Event Portal with ticketing, add-ons, promo codes, registration questions, waitlists, door check-in, refunds, and analytics. A relational DBMS (PostgreSQL 15+) was chosen because event ticketing requires **strict referential integrity**, **ACID transactions**, **row-level locking (`SELECT ... FOR UPDATE`)** to prevent overselling, and **rich relational aggregations** for insights.

**No-Login / Person-Switcher Note:** By design, there is **no authentication, no password column, and no reset token table**. The `users` table stores the 3 roles (`admin`, `organizer`, `student`), and the frontend sends `x-user-id` from the top-right Person Switcher dropdown. Backend middleware loads that user from PostgreSQL and enforces role permissions.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  users ||--o{ events : "creates (created_by)"
  users ||--o{ event_organizers : "assigned"
  events ||--o{ event_organizers : "has organizers"
  organizers ||--o{ events : "hosts"
  categories ||--o{ events : "categorizes"
  venues ||--o{ events : "hosts at"
  events ||--o{ event_dates : "has dates"
  events ||--o{ ticket_types : "offers"
  events ||--o{ addons : "offers"
  events ||--o{ promo_codes : "has promos"
  events ||--o{ registration_questions : "asks"
  users ||--o{ orders : "places"
  events ||--o{ orders : "receives"
  promo_codes ||--o{ orders : "applied to"
  orders ||--o{ order_items : "contains"
  ticket_types ||--o{ order_items : "ordered in"
  orders ||--o{ bookings : "generates"
  users ||--o{ bookings : "holds pass"
  events ||--o{ bookings : "for event"
  ticket_types ||--o{ bookings : "for ticket"
  bookings ||--o{ booking_addons : "includes"
  addons ||--o{ booking_addons : "attached to"
  bookings ||--o{ registration_answers : "answers"
  registration_questions ||--o{ registration_answers : "answered by"
  users ||--o{ waitlist_entries : "joins"
  events ||--o{ waitlist_entries : "has waitlist"
  ticket_types ||--o{ waitlist_entries : "for ticket"
  bookings ||--o| checkins : "checked in (1:1)"
  orders ||--o{ refunds : "refunded via"
  users ||--o{ alerts : "receives"
  users ||--o{ activity_log : "performs"
```

### Relationship Cardinalities
- **1:1 (One-to-One):** `bookings` ↔ `checkins` (`checkins.booking_id` is `UNIQUE`, so each booking has at most one check-in record).
- **1:N (One-to-Many):** `events` → `event_dates`, `events` → `ticket_types`, `events` → `addons`, `events` → `promo_codes`, `events` → `registration_questions`, `orders` → `order_items`, `orders` → `refunds`, `users` → `alerts`.
- **M:N (Many-to-Many) resolved via junction tables:**
  - `events` ↔ `users` (organizers) resolved via `event_organizers(event_id, user_id)`.
  - `orders` ↔ `ticket_types` resolved via `order_items`.
  - `bookings` ↔ `addons` resolved via `booking_addons`.
  - `bookings` ↔ `registration_questions` resolved via `registration_answers`.

---

## 3. Table-by-Table Data Dictionary

| # | Table | Purpose | Primary Key | Key Foreign Keys & ON DELETE |
|---|---|---|---|---|
| 1 | `users` | Campus persons (Admin, Organizer, Student) | `id` (UUID) | — |
| 2 | `organizers` | Public organizer crew profiles | `id` (UUID) | — |
| 3 | `venues` | Physical & online event locations | `id` (UUID) | — |
| 4 | `categories` | Event classification | `id` (UUID) | — |
| 5 | `events` | Core event metadata & shared capacity | `id` (UUID) | `organizer_id` RESTRICT, `category_id` RESTRICT, `venue_id` RESTRICT, `created_by` SET NULL |
| 6 | `event_dates` | One or more date/time slots per event | `id` (UUID) | `event_id` CASCADE |
| 7 | `event_organizers` | M:N assignment of organizers to events | `(event_id, user_id)` | `event_id` CASCADE, `user_id` CASCADE |
| 8 | `ticket_types` | Free, paid, donation, tiered, or hidden tickets | `id` (UUID) | `event_id` CASCADE |
| 9 | `addons` | Event merchandise/add-ons with stock | `id` (UUID) | `event_id` CASCADE |
| 10 | `promo_codes` | Percent/flat discounts & hidden ticket unlockers | `id` (UUID) | `event_id` CASCADE |
| 11 | `registration_questions` | Custom checkout questions per event | `id` (UUID) | `event_id` CASCADE |
| 12 | `orders` | Financial order totals & payment state | `id` (UUID) | `user_id` RESTRICT, `event_id` RESTRICT, `promo_id` SET NULL |
| 13 | `order_items` | Line items per ticket type in an order | `id` (UUID) | `order_id` CASCADE, `ticket_type_id` RESTRICT |
| 14 | `bookings` | Individual attendee pass (`ES-XXXXXX`) | `id` (UUID) | `order_id` SET NULL, `user_id` RESTRICT, `event_id` CASCADE, `ticket_type_id` RESTRICT |
| 15 | `booking_addons` | Add-ons attached to a booking | `id` (UUID) | `booking_id` CASCADE, `addon_id` RESTRICT |
| 16 | `registration_answers` | Answers to custom questions per booking | `id` (UUID) | `booking_id` CASCADE, `question_id` CASCADE |
| 17 | `waitlist_entries` | FIFO waitlist queue when event is full | `id` (UUID) | `user_id` CASCADE, `event_id` CASCADE, `ticket_type_id` CASCADE |
| 18 | `checkins` | Door IN/OUT check-in state per booking | `id` (UUID) | `booking_id` CASCADE, `event_id` CASCADE, `checked_by` SET NULL |
| 19 | `refunds` | Full or partial refund audit records | `id` (UUID) | `order_id` CASCADE, `created_by` SET NULL |
| 20 | `alerts` | In-app notifications for users | `id` (UUID) | `user_id` CASCADE, `related_event_id` SET NULL |
| 21 | `activity_log` | System audit trail populated by triggers | `id` (UUID) | `user_id` SET NULL |
| 22 | `settings` | Utility key-value store (`app_name`, `tax_percent`) | `key` (VARCHAR) | — |

---

## 4. Keys in EventSphere

- **Primary Key (PK):** `users.id`, `events.id`, `orders.id`, `settings.key` (natural key).
- **Composite Primary Key:** `event_organizers(event_id, user_id)` — prevents assigning the same organizer twice to the same event.
- **Candidate Keys:** In `users`, both `id` and `email` uniquely identify a user. In `events`, both `id` and `slug` are candidate keys. In `bookings`, both `id` and `pass_code` are candidate keys.
- **Super Keys:** Any superset of a candidate key, e.g. `(id, email)` in `users`, or `(pass_code, event_id)` in `bookings`.
- **Alternate Keys:** Candidate keys not chosen as the PK: `users.email`, `events.slug`, `organizers.slug`, `categories.name`, `bookings.pass_code`.
- **Foreign Keys (FK):** 25+ foreign keys enforcing referential integrity (e.g., `orders.user_id REFERENCES users(id) ON DELETE RESTRICT` prevents deleting a user who has financial orders).

---

## 5. Constraints (from `database/schema.sql`)

```sql
-- CHECK constraint on event status lifecycle
status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (
  status IN ('draft', 'published', 'registration_open', 'registration_closed', 'ongoing', 'completed', 'cancelled')
)

-- Composite UNIQUE constraint on promo codes per event
UNIQUE (event_id, code)

-- Partial UNIQUE index for duplicate active booking prevention
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_active
  ON bookings(user_id, event_id, ticket_type_id)
  WHERE state <> 'cancelled';
```

---

## 6. Normalization (1NF → 2NF → 3NF → BCNF)

1. **1NF (Atomic Values & No Repeating Groups):** An unnormalized booking form would store comma-separated ticket types, add-ons, and question answers in one row. EventSphere splits these into atomic rows in `order_items`, `booking_addons`, and `registration_answers`.
2. **2NF (No Partial Dependencies):** In `event_organizers(event_id, user_id, assigned_at)`, `assigned_at` depends on the whole composite key `(event_id, user_id)`. In `order_items`, `unit_price` and `quantity` depend on `order_items.id`, not on `order_id` alone.
3. **3NF (No Transitive Dependencies):** Event venue details (`address`, `city`, `is_online`) are stored in `venues` rather than `events`, and organizer bio/logo are in `organizers` rather than `events`. `events` only holds `venue_id` and `organizer_id`.
4. **BCNF:** Every determinant in all 22 tables is a candidate key (e.g., `promo_codes` has `id` and `(event_id, code)` as candidate keys, and all other attributes depend on them).

---

## 7. DDL Examples

```sql
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 8. DML & CRUD Examples (from Controllers)

- **INSERT:** `INSERT INTO bookings (order_id, user_id, event_id, ticket_type_id, pass_code, state, is_manual) VALUES ($1, $2, $3, $4, $5, 'booked', FALSE) RETURNING *;`
- **SELECT:** `SELECT * FROM order_summary WHERE user_id = $1 ORDER BY created_at DESC;`
- **UPDATE:** `UPDATE waitlist_entries SET state = 'offered', offered_at = NOW() WHERE id = $1 RETURNING *;`
- **DELETE:** `DELETE FROM events WHERE id = $1 RETURNING id;`

---

## 9. Joins Used in EventSphere

- **INNER JOIN:** `guest_event_details` joins `bookings` with `users`, `events`, `venues`, and `ticket_types`.
- **LEFT JOIN:** `event_booking_summary` left-joins `events` with `bookings` and `waitlist_entries` so events with 0 bookings still appear.
- **SELF / Multi-table Join:** `events` → `event_organizers` → `users` links events to their assigned organizer team.

---

## 10. Aggregates & Grouping

Used in `insightsController.js` and `views.sql`:
```sql
SELECT e.title,
       COUNT(o.id) FILTER (WHERE o.pay_state <> 'cancelled')::INT AS order_count,
       COALESCE(SUM(o.total) FILTER (WHERE o.pay_state IN ('paid','partially_refunded')), 0.00) AS revenue
FROM events e
LEFT JOIN orders o ON o.event_id = e.id
GROUP BY e.id, e.title
ORDER BY revenue DESC;
```

---

## 11. Subqueries

- **Correlated Subquery:** `eventsController.js` uses `(SELECT MIN(ed.starts_at) FROM event_dates ed WHERE ed.event_id = e.id)` to fetch each event's first date.
- **EXISTS Subquery:** Organizer event filtering uses `EXISTS (SELECT 1 FROM event_organizers eo WHERE eo.event_id = e.id AND eo.user_id = $1)`.

---

## 12. Views, Functions, Triggers & Indexes

- **7 Views (`database/views.sql`):** `event_booking_summary`, `guest_event_details`, `event_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`.
- **5 Functions (`database/functions.sql`):** `get_free_seats(UUID)`, `get_ticket_remaining(UUID)`, `validate_promo(UUID, VARCHAR)`, `get_event_booking_stats(UUID)`, `get_guests_for_event(UUID)`.
- **6 Triggers (`database/triggers.sql`):** `refresh_updated_at`, `log_event_changes`, `log_booking_changes`, `alert_on_booking`, `increment_promo_usage`, `alert_on_waitlist_offer`.
- **20 Indexes (`database/schema.sql`):** Including `idx_bookings_unique_active` partial unique index.

---

## 13. Transactions & ACID (`POST /api/checkout`)

1. `BEGIN` starts the transaction.
2. `SELECT * FROM events WHERE id = $1 FOR UPDATE` acquires a row-level lock on the event so concurrent checkouts serialize cleanly and cannot oversell.
3. Calls `get_free_seats(event_id)`, `get_ticket_remaining(ticket_type_id)`, and `validate_promo(event_id, code)`.
4. Computes all money totals (`subtotal`, `discount_amount`, `tax_amount`, `total`) on the backend from database prices only.
5. Inserts `orders`, `order_items`, `bookings`, `booking_addons`, and `registration_answers`, and decrements `addons.stock`.
6. `COMMIT` persists all changes atomically; any error triggers `ROLLBACK` with zero partial records.

---

## 14. Sample Viva Queries (15 Queries)

1. **Top 5 events by paid revenue:** `SELECT title, revenue FROM (SELECT e.title, COALESCE(SUM(o.total),0) AS revenue FROM events e LEFT JOIN orders o ON o.event_id = e.id AND o.pay_state IN ('paid','partially_refunded') GROUP BY e.id) t ORDER BY revenue DESC LIMIT 5;`
2. **Events with fill rate > 80%:** `SELECT title, fill_percentage FROM event_booking_summary WHERE fill_percentage > 80;`
3. **Students who booked more than 2 events:** `SELECT u.name, COUNT(DISTINCT b.event_id) AS events_booked FROM users u JOIN bookings b ON b.user_id = u.id WHERE b.state <> 'cancelled' GROUP BY u.id HAVING COUNT(DISTINCT b.event_id) > 2;`
4. **Remaining seats for an event:** `SELECT get_free_seats('50000000-0000-4000-8000-000000000004');`
5. **Check-in turnout per event:** `SELECT title, expected_count, in_count, turnout_percentage FROM event_checkin_summary;`
6. **Promo code effectiveness:** `SELECT code, times_used, total_discount_given FROM promo_usage_summary;`
7. **Unchecked-in guests for an ongoing event:** `SELECT guest_name, pass_code FROM guest_event_details WHERE event_id = '50000000-0000-4000-8000-000000000006' AND checkin_state IS NULL;`
8. **Total refunds issued:** `SELECT COUNT(*), SUM(amount) FROM refunds WHERE state = 'completed';`
9. **Multi-date events:** `SELECT e.title, COUNT(ed.id) AS date_count FROM events e JOIN event_dates ed ON ed.event_id = e.id GROUP BY e.id HAVING COUNT(ed.id) > 1;`
10. **Organizers and their assigned event count:** `SELECT u.name, COUNT(eo.event_id) AS assigned_events FROM users u LEFT JOIN event_organizers eo ON eo.user_id = u.id WHERE u.role = 'organizer' GROUP BY u.id;`
11. **Add-on revenue:** `SELECT a.name, SUM(ba.quantity * ba.unit_price) AS revenue FROM addons a JOIN booking_addons ba ON ba.addon_id = a.id GROUP BY a.id;`
12. **Waitlist queue ordered FIFO:** `SELECT u.name, w.quantity, w.state, w.created_at FROM waitlist_entries w JOIN users u ON u.id = w.user_id ORDER BY w.created_at ASC;`
13. **Monthly revenue trend:** `SELECT * FROM monthly_booking_stats;`
14. **Categories with no published events:** `SELECT c.name FROM categories c WHERE NOT EXISTS (SELECT 1 FROM events e WHERE e.category_id = c.id AND e.status <> 'draft');`
15. **Latest 10 audit log entries:** `SELECT action, entity_type, details, created_at FROM activity_log ORDER BY created_at DESC LIMIT 10;`

---

## 15. DBMS Concept Checklist

| Concept | Where Implemented | Count |
|---|---|---|
| Tables (3NF/BCNF) | `database/schema.sql` | 22 (21 core + `settings`) |
| Views | `database/views.sql` | 7 |
| Stored Functions (PL/pgSQL) | `database/functions.sql` | 5 |
| Triggers | `database/triggers.sql` | 6 |
| Indexes (incl. Partial Unique) | `database/schema.sql` | 20 |
| ACID Transactions + `FOR UPDATE` | `checkoutController.js`, `ordersController.js`, `waitlistController.js` | 3+ |
