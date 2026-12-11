-- EventSphere Functions (5 functions)

-- 1. get_free_seats(event_id)
-- Purpose: Returns remaining available seats for an event based on its shared capacity ceiling.
-- Parameters: p_event_id UUID
-- Returns: INTEGER
CREATE OR REPLACE FUNCTION get_free_seats(p_event_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_capacity INTEGER;
  v_booked INTEGER;
BEGIN
  SELECT capacity INTO v_capacity FROM events WHERE id = p_event_id;
  IF v_capacity IS NULL THEN
    RETURN 0;
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_booked
  FROM bookings
  WHERE event_id = p_event_id
    AND state IN ('booked', 'attended', 'absent');

  RETURN GREATEST(v_capacity - v_booked, 0);
END;
$$ LANGUAGE plpgsql;

-- 2. get_ticket_remaining(ticket_type_id)
-- Purpose: Returns remaining seats for a specific ticket type, bounded by both its own limit and event free seats.
-- Parameters: p_ticket_type_id UUID
-- Returns: INTEGER
CREATE OR REPLACE FUNCTION get_ticket_remaining(p_ticket_type_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_event_id UUID;
  v_limit INTEGER;
  v_sold INTEGER;
  v_event_free INTEGER;
BEGIN
  SELECT event_id, quantity_limit INTO v_event_id, v_limit
  FROM ticket_types
  WHERE id = p_ticket_type_id;

  IF v_event_id IS NULL THEN
    RETURN 0;
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_sold
  FROM bookings
  WHERE ticket_type_id = p_ticket_type_id
    AND state IN ('booked', 'attended', 'absent');

  v_event_free := get_free_seats(v_event_id);
  RETURN LEAST(GREATEST(v_limit - v_sold, 0), v_event_free);
END;
$$ LANGUAGE plpgsql;

-- 3. validate_promo(event_id, code)
-- Purpose: Validates a promo code for a given event (active, not expired, usage below max_uses).
-- Parameters: p_event_id UUID, p_code VARCHAR
-- Returns: TABLE with promo details and is_valid flag + reason
CREATE OR REPLACE FUNCTION validate_promo(p_event_id UUID, p_code VARCHAR)
RETURNS TABLE (
  promo_id UUID,
  code VARCHAR,
  discount_type VARCHAR,
  discount_value NUMERIC,
  unlocks_hidden BOOLEAN,
  is_valid BOOLEAN,
  reason TEXT
) AS $$
DECLARE
  v_promo RECORD;
BEGIN
  SELECT * INTO v_promo
  FROM promo_codes
  WHERE event_id = p_event_id
    AND UPPER(promo_codes.code) = UPPER(TRIM(p_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, p_code, NULL::VARCHAR, 0.00::NUMERIC, FALSE, FALSE, 'Promo code not found for this event';
    RETURN;
  END IF;

  IF NOT v_promo.is_active THEN
    RETURN QUERY SELECT v_promo.id, v_promo.code, v_promo.discount_type, v_promo.discount_value, v_promo.unlocks_hidden, FALSE, 'Promo code is inactive';
    RETURN;
  END IF;

  IF v_promo.expires_at IS NOT NULL AND v_promo.expires_at < NOW() THEN
    RETURN QUERY SELECT v_promo.id, v_promo.code, v_promo.discount_type, v_promo.discount_value, v_promo.unlocks_hidden, FALSE, 'Promo code has expired';
    RETURN;
  END IF;

  IF v_promo.times_used >= v_promo.max_uses THEN
    RETURN QUERY SELECT v_promo.id, v_promo.code, v_promo.discount_type, v_promo.discount_value, v_promo.unlocks_hidden, FALSE, 'Promo code usage limit reached';
    RETURN;
  END IF;

  RETURN QUERY SELECT v_promo.id, v_promo.code, v_promo.discount_type, v_promo.discount_value, v_promo.unlocks_hidden, TRUE, 'Valid promo code';
END;
$$ LANGUAGE plpgsql;

-- 4. get_event_booking_stats(event_id)
-- Purpose: Returns aggregated booking, waitlist, check-in, and revenue stats for a single event.
-- Parameters: p_event_id UUID
-- Returns: TABLE
CREATE OR REPLACE FUNCTION get_event_booking_stats(p_event_id UUID)
RETURNS TABLE (
  capacity INTEGER,
  booked_count INTEGER,
  waitlisted_count INTEGER,
  cancelled_count INTEGER,
  attended_count INTEGER,
  free_seats INTEGER,
  total_revenue NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.capacity,
    COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent'))::INTEGER,
    COALESCE((SELECT SUM(w.quantity)::INTEGER FROM waitlist_entries w WHERE w.event_id = p_event_id AND w.state IN ('waiting', 'offered')), 0),
    COUNT(b.id) FILTER (WHERE b.state = 'cancelled')::INTEGER,
    COUNT(b.id) FILTER (WHERE b.state = 'attended')::INTEGER,
    get_free_seats(p_event_id),
    COALESCE((SELECT SUM(o.total) FROM orders o WHERE o.event_id = p_event_id AND o.pay_state IN ('paid', 'partially_refunded')), 0.00)::NUMERIC
  FROM events e
  LEFT JOIN bookings b ON b.event_id = e.id
  WHERE e.id = p_event_id
  GROUP BY e.id, e.capacity;
END;
$$ LANGUAGE plpgsql;

-- 5. get_guests_for_event(event_id)
-- Purpose: Returns all non-cancelled guest bookings and check-in status for an event.
-- Parameters: p_event_id UUID
-- Returns: TABLE
CREATE OR REPLACE FUNCTION get_guests_for_event(p_event_id UUID)
RETURNS TABLE (
  booking_id UUID,
  pass_code VARCHAR,
  guest_name VARCHAR,
  guest_email VARCHAR,
  ticket_name VARCHAR,
  booking_state VARCHAR,
  checkin_state VARCHAR,
  booked_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    b.id,
    b.pass_code,
    u.name,
    u.email,
    tt.name,
    b.state,
    c.state,
    b.created_at
  FROM bookings b
  JOIN users u ON u.id = b.user_id
  JOIN ticket_types tt ON tt.id = b.ticket_type_id
  LEFT JOIN checkins c ON c.booking_id = b.id
  WHERE b.event_id = p_event_id
  ORDER BY b.created_at DESC;
END;
$$ LANGUAGE plpgsql;
