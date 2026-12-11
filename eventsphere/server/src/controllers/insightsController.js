const { query } = require('../config/db');
const { toCsv } = require('../utils/helpers');

exports.getOverview = async (req, res, next) => {
  try {
    const [eventsRes, bookingsRes, revenueRes, usersRes, checkinRes] = await Promise.all([
      query(`SELECT COUNT(*)::INT AS total, COUNT(*) FILTER (WHERE status IN ('published','registration_open','ongoing'))::INT AS active FROM events`),
      query(`SELECT COUNT(*)::INT AS total FROM bookings WHERE state <> 'cancelled'`),
      query(`SELECT COALESCE(SUM(total), 0)::NUMERIC(10,2) AS paid_revenue FROM orders WHERE pay_state IN ('paid','partially_refunded')`),
      query(`SELECT COUNT(*)::INT AS total FROM users WHERE is_active = TRUE`),
      query(`SELECT COALESCE(SUM(in_count), 0)::INT AS total_in FROM event_checkin_summary`),
    ]);

    res.json({
      success: true,
      data: {
        total_events: eventsRes.rows[0].total,
        active_events: eventsRes.rows[0].active,
        total_bookings: bookingsRes.rows[0].total,
        total_revenue: Number(revenueRes.rows[0].paid_revenue),
        total_users: usersRes.rows[0].total,
        total_checked_in: checkinRes.rows[0].total_in,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getSalesByEvent = async (req, res, next) => {
  try {
    const { format } = req.query;
    const { rows } = await query(
      `SELECT
         e.id AS event_id,
         e.title,
         e.status,
         e.capacity,
         COALESCE(ebs.booked_count, 0) AS booked_count,
         COALESCE(ebs.fill_percentage, 0) AS fill_percentage,
         COALESCE(SUM(o.total) FILTER (WHERE o.pay_state IN ('paid','partially_refunded')), 0.00)::NUMERIC(10,2) AS revenue,
         COUNT(o.id) FILTER (WHERE o.pay_state <> 'cancelled')::INT AS order_count
       FROM events e
       LEFT JOIN event_booking_summary ebs ON ebs.event_id = e.id
       LEFT JOIN orders o ON o.event_id = e.id
       GROUP BY e.id, e.title, e.status, e.capacity, ebs.booked_count, ebs.fill_percentage
       ORDER BY revenue DESC, booked_count DESC`
    );

    if (format === 'csv') {
      const csv = toCsv(rows, [
        { key: 'title', label: 'Event' },
        { key: 'status', label: 'Status' },
        { key: 'capacity', label: 'Capacity' },
        { key: 'booked_count', label: 'Booked' },
        { key: 'fill_percentage', label: 'Fill %' },
        { key: 'order_count', label: 'Orders' },
        { key: 'revenue', label: 'Revenue (INR)' },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="sales-by-event.csv"');
      return res.send(csv);
    }

    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getBookingsByMonth = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM monthly_booking_stats');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getTicketSales = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM ticket_sales_summary ORDER BY sold_count DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getPromoUsage = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM promo_usage_summary ORDER BY times_used DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getTurnout = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM event_checkin_summary ORDER BY expected_count DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};
