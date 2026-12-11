-- ============================================================================
-- EventSphere - PostgreSQL Functions
-- Run after schema.sql and views.sql
-- ============================================================================

-- 1. get_available_seats(p_event_id UUID) RETURNS INT
-- Computes remaining seats dynamically from max_participants minus active registrations.
CREATE OR REPLACE FUNCTION get_available_seats(p_event_id UUID)
RETURNS INT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_max INT;
    v_taken INT;
BEGIN
    SELECT max_participants INTO v_max
    FROM events
    WHERE id = p_event_id;

    IF v_max IS NULL THEN
        RETURN 0;
    END IF;

    SELECT COUNT(*)::INT INTO v_taken
    FROM registrations
    WHERE event_id = p_event_id
      AND registration_status IN ('registered', 'attended', 'absent');

    RETURN GREATEST(v_max - v_taken, 0);
END;
$$;

-- 2. get_event_registration_stats(p_event_id UUID)
-- Returns total, active, cancelled, available seats, and utilization percentage for one event.
CREATE OR REPLACE FUNCTION get_event_registration_stats(p_event_id UUID)
RETURNS TABLE (
    total INT,
    active INT,
    cancelled INT,
    available INT,
    utilization NUMERIC
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_max INT;
BEGIN
    SELECT max_participants INTO v_max
    FROM events
    WHERE id = p_event_id;

    RETURN QUERY
    SELECT
        COUNT(r.id)::INT AS total,
        COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent'))::INT AS active,
        COUNT(r.id) FILTER (WHERE r.registration_status = 'cancelled')::INT AS cancelled,
        GREATEST(
            COALESCE(v_max, 0) - COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent'))::INT,
            0
        ) AS available,
        COALESCE(
            ROUND(
                (COUNT(r.id) FILTER (WHERE r.registration_status IN ('registered', 'attended', 'absent')) * 100.0)
                / NULLIF(v_max, 0),
                2
            ),
            0.00
        ) AS utilization
    FROM registrations r
    WHERE r.event_id = p_event_id;
END;
$$;

-- 3. get_participants_for_event(p_event_id UUID)
-- Returns the complete participant list for a given event with attendance status.
CREATE OR REPLACE FUNCTION get_participants_for_event(p_event_id UUID)
RETURNS TABLE (
    registration_id UUID,
    user_id UUID,
    full_name VARCHAR,
    email VARCHAR,
    phone VARCHAR,
    department VARCHAR,
    academic_year INT,
    registration_date TIMESTAMPTZ,
    registration_status VARCHAR,
    attendance_status VARCHAR,
    marked_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        r.id AS registration_id,
        u.id AS user_id,
        u.full_name,
        u.email,
        u.phone,
        u.department,
        u.academic_year,
        r.registration_date,
        r.registration_status,
        a.attendance_status,
        a.marked_at
    FROM registrations r
    INNER JOIN users u ON u.id = r.user_id
    LEFT JOIN attendance a ON a.registration_id = r.id
    WHERE r.event_id = p_event_id
    ORDER BY r.registration_date ASC;
$$;
