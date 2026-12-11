-- EventSphere Views (7 views)

-- 1. event_booking_summary: capacity, active booked count, waitlisted count, fill percentage
CREATE OR REPLACE VIEW event_booking_summary AS
SELECT
  e.id AS event_id,
  e.title,
  e.slug,
  e.status,
  e.capacity,
  COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent'))::INTEGER AS booked_count,
  COALESCE(w.waitlisted_count, 0)::INTEGER AS waitlisted_count,
  GREATEST(e.capacity - COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent')), 0)::INTEGER AS free_seats,
  CASE
    WHEN e.capacity > 0 THEN
      ROUND((COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent'))::NUMERIC / e.capacity) * 100, 2)
    ELSE 0
  END AS fill_percentage
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id
LEFT JOIN (
  SELECT event_id, SUM(quantity) AS waitlisted_count
  FROM waitlist_entries
  WHERE state IN ('waiting', 'offered')
  GROUP BY event_id
) w ON w.event_id = e.id
GROUP BY e.id, e.title, e.slug, e.status, e.capacity, w.waitlisted_count;

-- 2. guest_event_details: booking joined with user, event, ticket type, venue, and checkin state
CREATE OR REPLACE VIEW guest_event_details AS
SELECT
  b.id AS booking_id,
  b.pass_code,
  b.state AS booking_state,
  b.is_manual,
  b.created_at AS booked_at,
  b.order_id,
  u.id AS user_id,
  u.name AS guest_name,
  u.email AS guest_email,
  u.department,
  u.year_of_study,
  e.id AS event_id,
  e.title AS event_title,
  e.slug AS event_slug,
  e.status AS event_status,
  v.name AS venue_name,
  v.is_online,
  tt.id AS ticket_type_id,
  tt.name AS ticket_name,
  tt.kind AS ticket_kind,
  tt.price AS ticket_price,
  c.state AS checkin_state,
  c.checked_in_at,
  c.checked_out_at
FROM bookings b
JOIN users u ON u.id = b.user_id
JOIN events e ON e.id = b.event_id
JOIN venues v ON v.id = e.venue_id
JOIN ticket_types tt ON tt.id = b.ticket_type_id
LEFT JOIN checkins c ON c.booking_id = b.id;

-- 3. event_checkin_summary: expected attendees, currently IN, currently OUT, turnout %
CREATE OR REPLACE VIEW event_checkin_summary AS
SELECT
  e.id AS event_id,
  e.title,
  COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent'))::INTEGER AS expected_count,
  COUNT(c.id) FILTER (WHERE c.state = 'in')::INTEGER AS in_count,
  COUNT(c.id) FILTER (WHERE c.state = 'out')::INTEGER AS out_count,
  COUNT(b.id) FILTER (WHERE b.state = 'attended')::INTEGER AS attended_count,
  CASE
    WHEN COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent')) > 0 THEN
      ROUND(
        (COUNT(b.id) FILTER (WHERE b.state = 'attended')::NUMERIC /
         COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent'))) * 100,
        2
      )
    ELSE 0
  END AS turnout_percentage
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id
LEFT JOIN checkins c ON c.booking_id = b.id
GROUP BY e.id, e.title;

-- 4. monthly_booking_stats: bookings and paid/pending revenue grouped by month
CREATE OR REPLACE VIEW monthly_booking_stats AS
SELECT
  TO_CHAR(DATE_TRUNC('month', b.created_at), 'YYYY-MM') AS month_key,
  TO_CHAR(DATE_TRUNC('month', b.created_at), 'Mon YYYY') AS month_label,
  COUNT(b.id) FILTER (WHERE b.state <> 'cancelled')::INTEGER AS booking_count,
  COALESCE(SUM(o.total) FILTER (WHERE o.pay_state IN ('paid', 'partially_refunded')), 0.00)::NUMERIC(10, 2) AS paid_revenue,
  COALESCE(SUM(o.total) FILTER (WHERE o.pay_state = 'pending'), 0.00)::NUMERIC(10, 2) AS pending_revenue
FROM bookings b
LEFT JOIN orders o ON o.id = b.order_id
GROUP BY DATE_TRUNC('month', b.created_at)
ORDER BY DATE_TRUNC('month', b.created_at);

-- 5. ticket_sales_summary: per ticket type sold count, revenue, and remaining seats
CREATE OR REPLACE VIEW ticket_sales_summary AS
SELECT
  tt.id AS ticket_type_id,
  tt.event_id,
  e.title AS event_title,
  tt.name AS ticket_name,
  tt.kind,
  tt.price,
  tt.quantity_limit,
  COALESCE(COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent')), 0)::INTEGER AS sold_count,
  GREATEST(tt.quantity_limit - COALESCE(COUNT(b.id) FILTER (WHERE b.state IN ('booked', 'attended', 'absent')), 0), 0)::INTEGER AS remaining_count,
  COALESCE(SUM(oi.line_total), 0.00)::NUMERIC(10, 2) AS total_revenue
FROM ticket_types tt
JOIN events e ON e.id = tt.event_id
LEFT JOIN bookings b ON b.ticket_type_id = tt.id
LEFT JOIN order_items oi ON oi.ticket_type_id = tt.id AND oi.order_id = b.order_id
GROUP BY tt.id, tt.event_id, e.title, tt.name, tt.kind, tt.price, tt.quantity_limit;

-- 6. promo_usage_summary: per promo code uses and total discount given
CREATE OR REPLACE VIEW promo_usage_summary AS
SELECT
  p.id AS promo_id,
  p.event_id,
  e.title AS event_title,
  p.code,
  p.discount_type,
  p.discount_value,
  p.max_uses,
  p.times_used,
  p.is_active,
  p.expires_at,
  COALESCE(SUM(o.discount_amount) FILTER (WHERE o.pay_state <> 'cancelled'), 0.00)::NUMERIC(10, 2) AS total_discount_given
FROM promo_codes p
JOIN events e ON e.id = p.event_id
LEFT JOIN orders o ON o.promo_id = p.id
GROUP BY p.id, p.event_id, e.title, p.code, p.discount_type, p.discount_value, p.max_uses, p.times_used, p.is_active, p.expires_at;

-- 7. order_summary: order joined with buyer, event, and promo
CREATE OR REPLACE VIEW order_summary AS
SELECT
  o.id AS order_id,
  o.user_id,
  u.name AS buyer_name,
  u.email AS buyer_email,
  o.event_id,
  e.title AS event_title,
  e.slug AS event_slug,
  o.promo_id,
  p.code AS promo_code,
  o.subtotal,
  o.discount_amount,
  o.tax_amount,
  o.total,
  o.pay_state,
  o.marketing_opt_in,
  o.created_at
FROM orders o
JOIN users u ON u.id = o.user_id
JOIN events e ON e.id = o.event_id
LEFT JOIN promo_codes p ON p.id = o.promo_id;
