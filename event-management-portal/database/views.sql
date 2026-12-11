-- ============================================================================
-- EventSphere - PostgreSQL Views
-- Run after schema.sql
-- ============================================================================

-- 1. event_registration_summary
-- Summarizes registration counts, available seats, and capacity utilization per event.
CREATE OR REPLACE VIEW event_registration_summary AS
SELECT
    e.id AS event_id,
    e.title,
    c.category_name AS category,
    e.event_date,
    e.status,
    e.max_participants,
    COUNT(r.id)::INT AS total_registrations,
    COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent'))::INT AS active_registrations,
    (e.max_participants - COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent')))::INT AS available_seats,
    ROUND(
        (COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent')) * 100.0)
        / NULLIF(e.max_participants, 0),
        2
    ) AS capacity_utilization_pct
FROM events e
INNER JOIN categories c ON c.id = e.category_id
LEFT JOIN registrations r ON r.event_id = e.id
GROUP BY e.id, e.title, c.category_name, e.event_date, e.status, e.max_participants;

-- 2. participant_event_details
-- Joins users, events, and registrations for participant rosters and attendance sheets.
CREATE OR REPLACE VIEW participant_event_details AS
SELECT
    r.id AS registration_id,
    r.user_id,
    r.event_id,
    u.full_name,
    u.email,
    u.phone,
    u.department,
    u.academic_year,
    u.organization,
    e.title AS event_title,
    e.event_date,
    e.venue,
    e.status AS event_status,
    r.registration_date,
    r.registration_status
FROM registrations r
INNER JOIN users u ON u.id = r.user_id
INNER JOIN events e ON e.id = r.event_id;

-- 3. event_attendance_summary
-- Summarizes attendance statistics per event (LEFT JOIN ensures events with 0 attendance appear).
CREATE OR REPLACE VIEW event_attendance_summary AS
SELECT
    e.id AS event_id,
    e.title,
    e.event_date,
    e.status,
    COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled')::INT AS total_registrations,
    COUNT(a.id) FILTER (WHERE a.attendance_status = 'present')::INT AS present_count,
    COUNT(a.id) FILTER (WHERE a.attendance_status = 'absent')::INT AS absent_count,
    COALESCE(
        ROUND(
            (COUNT(a.id) FILTER (WHERE a.attendance_status = 'present') * 100.0)
            / NULLIF(COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled'), 0),
            2
        ),
        0.00
    ) AS attendance_pct
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
LEFT JOIN attendance a ON a.registration_id = r.id
GROUP BY e.id, e.title, e.event_date, e.status;

-- 4. monthly_registration_stats
-- Aggregates registrations, distinct events, and distinct participants by YYYY-MM.
CREATE OR REPLACE VIEW monthly_registration_stats AS
SELECT
    TO_CHAR(DATE_TRUNC('month', r.registration_date), 'YYYY-MM') AS month,
    COUNT(r.id)::INT AS total_registrations,
    COUNT(DISTINCT r.event_id)::INT AS distinct_events,
    COUNT(DISTINCT r.user_id)::INT AS distinct_users
FROM registrations r
GROUP BY DATE_TRUNC('month', r.registration_date)
ORDER BY month ASC;
