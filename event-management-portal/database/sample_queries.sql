-- ============================================================================
-- EventSphere - 20 Viva-Ready Sample SQL Queries
-- Demonstrates core DBMS concepts on the EventSphere schema.
-- ============================================================================

-- 1. INSERT: Add a new event category
INSERT INTO categories (category_name, description, color)
VALUES ('Alumni Meet', 'Networking sessions with alumni speakers', '#0EA5E9');

-- 2. SELECT with WHERE & ORDER BY: Find upcoming open events sorted by date
SELECT id, title, event_date, venue, max_participants
FROM events
WHERE status = 'registration_open'
  AND event_date >= CURRENT_DATE
ORDER BY event_date ASC, start_time ASC;

-- 3. UPDATE: Update venue for a specific event
UPDATE events
SET venue = 'Main Auditorium, Block A'
WHERE title = 'TechFest 2026 — National Level Hackathon';

-- 4. DELETE: Remove an unused notification that has already been read
DELETE FROM notifications
WHERE is_read = TRUE
  AND created_at < NOW() - INTERVAL '30 days';

-- 5. DISTINCT: List all unique departments among registered students
SELECT DISTINCT department
FROM users
WHERE role = 'student' AND department IS NOT NULL
ORDER BY department ASC;

-- 6. LIMIT & OFFSET: Paginate published events (Page 1, 5 items per page)
SELECT id, title, event_date, status
FROM events
WHERE status != 'draft'
ORDER BY event_date DESC
LIMIT 5 OFFSET 0;

-- 7. GROUP BY & HAVING: Categories with more than 1 event
SELECT c.category_name, COUNT(e.id) AS event_count
FROM categories c
INNER JOIN events e ON e.category_id = c.id
GROUP BY c.id, c.category_name
HAVING COUNT(e.id) > 1
ORDER BY event_count DESC;

-- 8. INNER JOIN: List all active registrations with student name and event title
SELECT r.id, u.full_name, u.email, e.title AS event_title, r.registration_status
FROM registrations r
INNER JOIN users u ON u.id = r.user_id
INNER JOIN events e ON e.id = r.event_id
WHERE r.registration_status = 'registered';

-- 9. LEFT JOIN: List all events and their registration counts (including events with 0 registrations)
SELECT e.title, e.status, COUNT(r.id) AS total_registrations
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
GROUP BY e.id, e.title, e.status
ORDER BY total_registrations DESC;

-- 10. RIGHT JOIN: List all categories and any events belonging to them
SELECT c.category_name, e.title AS event_title, e.status
FROM events e
RIGHT JOIN categories c ON c.id = e.category_id
ORDER BY c.category_name ASC;

-- 11. FULL OUTER JOIN: Compare all organizers and event_organizers assignments
SELECT u.full_name AS organizer_name, eo.event_id, eo.assigned_at
FROM users u
FULL OUTER JOIN event_organizers eo ON eo.organizer_id = u.id
WHERE u.role = 'organizer' OR eo.id IS NOT NULL;

-- 12. Aggregate Functions (COUNT, SUM, AVG, MIN, MAX): Overall event capacity metrics
SELECT
    COUNT(*) AS total_events,
    SUM(max_participants) AS total_capacity,
    ROUND(AVG(max_participants), 2) AS avg_capacity,
    MIN(max_participants) AS min_capacity,
    MAX(max_participants) AS max_capacity
FROM events;

-- 13. Subquery: Events with above-average active registrations
SELECT e.id, e.title, COUNT(r.id) AS reg_count
FROM events e
INNER JOIN registrations r ON r.event_id = e.id
WHERE r.registration_status != 'cancelled'
GROUP BY e.id, e.title
HAVING COUNT(r.id) > (
    SELECT AVG(cnt)
    FROM (
        SELECT COUNT(*) AS cnt
        FROM registrations
        WHERE registration_status != 'cancelled'
        GROUP BY event_id
    ) sub
);

-- 14. Subquery: Students registered in more than 1 event
SELECT u.id, u.full_name, u.email
FROM users u
WHERE u.role = 'student'
  AND (
      SELECT COUNT(*)
      FROM registrations r
      WHERE r.user_id = u.id AND r.registration_status != 'cancelled'
  ) > 1;

-- 15. NOT EXISTS / LEFT JOIN: Events with zero registrations
SELECT e.id, e.title, e.status, e.event_date
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
WHERE r.id IS NULL;

-- 16. Window Function (RANK): Most popular event per category
SELECT category_name, title, reg_count
FROM (
    SELECT
        c.category_name,
        e.title,
        COUNT(r.id) AS reg_count,
        RANK() OVER (PARTITION BY c.id ORDER BY COUNT(r.id) DESC) AS rnk
    FROM categories c
    INNER JOIN events e ON e.category_id = c.id
    LEFT JOIN registrations r ON r.event_id = e.id AND r.registration_status != 'cancelled'
    GROUP BY c.id, c.category_name, e.id, e.title
) ranked
WHERE rnk = 1;

-- 17. View Usage: Query event_registration_summary view for utilization > 50%
SELECT event_id, title, active_registrations, max_participants, capacity_utilization_pct
FROM event_registration_summary
WHERE capacity_utilization_pct >= 50
ORDER BY capacity_utilization_pct DESC;

-- 18. View Usage: Query event_attendance_summary view
SELECT title, total_registrations, present_count, absent_count, attendance_pct
FROM event_attendance_summary
ORDER BY event_date DESC;

-- 19. Function Usage: Check available seats for a specific event using stored function
SELECT id, title, max_participants, get_available_seats(id) AS available_seats
FROM events
WHERE status = 'registration_open';

-- 20. Function Usage: Fetch full participant roster for an event using table-returning function
SELECT * FROM get_participants_for_event(
    (SELECT id FROM events ORDER BY created_at ASC LIMIT 1)
);
