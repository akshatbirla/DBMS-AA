const { pool, query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { generatePassCode, getPagination, toCsv } = require('../utils/helpers');

/**
 * Helper: After seats are freed on an event, offer the oldest 'waiting' waitlist entry that fits.
 * Trigger `alert_on_waitlist_offer` automatically inserts the alert row.
 */
async function offerNextWaitlist(client, eventId) {
  const freeRes = await client.query('SELECT get_free_seats($1) AS free_seats', [eventId]);
  const freeSeats = freeRes.rows[0]?.free_seats || 0;
  if (freeSeats <= 0) return null;

  const wlRes = await client.query(
    `SELECT * FROM waitlist_entries
     WHERE event_id = $1 AND state = 'waiting' AND quantity <= $2
     ORDER BY created_at ASC
     LIMIT 1
     FOR UPDATE`,
    [eventId, freeSeats]
  );
  if (!wlRes.rows.length) return null;

  const updated = await client.query(
    `UPDATE waitlist_entries SET state = 'offered', offered_at = NOW() WHERE id = $1 RETURNING *`,
    [wlRes.rows[0].id]
  );
  return updated.rows[0];
}

exports.listOrders = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { role, id: userId } = req.currentUser;
    const { event_id, pay_state, format } = req.query;

    const params = [];
    const conditions = [];

    if (role === 'student') {
      params.push(userId);
      conditions.push(`os.user_id = $${params.length}`);
    } else if (role === 'organizer') {
      params.push(userId);
      conditions.push(`EXISTS (SELECT 1 FROM event_organizers eo WHERE eo.event_id = os.event_id AND eo.user_id = $${params.length})`);
    }

    if (event_id) {
      params.push(event_id);
      conditions.push(`os.event_id = $${params.length}`);
    }
    if (pay_state) {
      params.push(pay_state);
      conditions.push(`os.pay_state = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    if (format === 'csv') {
      const { rows } = await query(`SELECT * FROM order_summary os ${whereClause} ORDER BY os.created_at DESC`, params);
      const csv = toCsv(rows, [
        { key: 'order_id', label: 'Order ID' },
        { key: 'buyer_name', label: 'Buyer' },
        { key: 'buyer_email', label: 'Email' },
        { key: 'event_title', label: 'Event' },
        { key: 'subtotal', label: 'Subtotal' },
        { key: 'discount_amount', label: 'Discount' },
        { key: 'tax_amount', label: 'Tax' },
        { key: 'total', label: 'Total' },
        { key: 'pay_state', label: 'Payment State' },
        { key: 'created_at', label: 'Created At' },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
      return res.send(csv);
    }

    const countRes = await query(`SELECT COUNT(*)::INT AS total FROM order_summary os ${whereClause}`, params);
    const total = countRes.rows[0].total;

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT * FROM order_summary os ${whereClause} ORDER BY os.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const orderRes = await query('SELECT * FROM order_summary WHERE order_id = $1', [id]);
    if (!orderRes.rows.length) throw new ApiError(404, 'Order not found');
    const order = orderRes.rows[0];

    if (req.currentUser.role === 'student' && order.user_id !== req.currentUser.id) {
      throw new ApiError(403, 'Forbidden');
    }
    if (req.currentUser.role === 'organizer') {
      const orgCheck = await query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [order.event_id, req.currentUser.id]);
      if (!orgCheck.rows.length) throw new ApiError(403, 'You are not assigned to this event');
    }

    const [itemsRes, bookingsRes, refundsRes] = await Promise.all([
      query(
        `SELECT oi.*, tt.name AS ticket_name FROM order_items oi JOIN ticket_types tt ON tt.id = oi.ticket_type_id WHERE oi.order_id = $1`,
        [id]
      ),
      query('SELECT * FROM guest_event_details WHERE order_id = $1', [id]),
      query('SELECT * FROM refunds WHERE order_id = $1 ORDER BY created_at DESC', [id]),
    ]);

    res.json({
      success: true,
      data: { ...order, items: itemsRes.rows, bookings: bookingsRes.rows, refunds: refundsRes.rows },
    });
  } catch (err) {
    next(err);
  }
};

exports.markPaid = async (req, res, next) => {
  try {
    const { id } = req.params;
    const ordRes = await query('SELECT * FROM orders WHERE id = $1', [id]);
    if (!ordRes.rows.length) throw new ApiError(404, 'Order not found');
    const order = ordRes.rows[0];

    if (req.currentUser.role === 'organizer') {
      const orgCheck = await query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [order.event_id, req.currentUser.id]);
      if (!orgCheck.rows.length) throw new ApiError(403, 'You are not assigned to this event');
    }

    const { rows } = await query(
      `UPDATE orders SET pay_state = 'paid' WHERE id = $1 RETURNING *`,
      [id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const ordRes = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!ordRes.rows.length) throw new ApiError(404, 'Order not found');
    const order = ordRes.rows[0];

    if (req.currentUser.role === 'student' && order.user_id !== req.currentUser.id) {
      throw new ApiError(403, 'You can only cancel your own orders');
    }

    await client.query(`UPDATE orders SET pay_state = 'cancelled' WHERE id = $1`, [id]);
    await client.query(`UPDATE bookings SET state = 'cancelled' WHERE order_id = $1 AND state <> 'cancelled'`, [id]);

    const offered = await offerNextWaitlist(client, order.event_id);
    await client.query('COMMIT');
    res.json({ success: true, data: { order_id: id, pay_state: 'cancelled', waitlist_offered: offered } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.refundOrder = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { amount, reason = 'Admin refund' } = req.body;

    const ordRes = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!ordRes.rows.length) throw new ApiError(404, 'Order not found');
    const order = ordRes.rows[0];

    const refundAmount = Number(amount ?? order.total);
    if (refundAmount <= 0 || refundAmount > Number(order.total)) {
      throw new ApiError(400, `Refund amount must be between ₹0.01 and ₹${order.total}`);
    }

    const isFull = refundAmount >= Number(order.total);
    const newPayState = isFull ? 'refunded' : 'partially_refunded';

    const refRes = await client.query(
      `INSERT INTO refunds (order_id, amount, reason, state, created_by)
       VALUES ($1, $2, $3, 'completed', $4)
       RETURNING *`,
      [id, refundAmount, reason, req.currentUser.id]
    );

    await client.query('UPDATE orders SET pay_state = $1 WHERE id = $2', [newPayState, id]);

    let offered = null;
    if (isFull) {
      await client.query(`UPDATE bookings SET state = 'cancelled' WHERE order_id = $1 AND state <> 'cancelled'`, [id]);
      offered = await offerNextWaitlist(client, order.event_id);
    }

    await client.query('COMMIT');
    res.json({ success: true, data: { refund: refRes.rows[0], pay_state: newPayState, waitlist_offered: offered } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT ged.*, o.pay_state, o.total AS order_total,
              (SELECT MIN(ed.starts_at) FROM event_dates ed WHERE ed.event_id = ged.event_id) AS starts_at
       FROM guest_event_details ged
       LEFT JOIN orders o ON o.id = ged.order_id
       WHERE ged.user_id = $1
       ORDER BY ged.booked_at DESC`,
      [req.currentUser.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.cancelBooking = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    const bRes = await client.query(
      `SELECT b.*, e.status AS event_status, e.registration_deadline
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1 FOR UPDATE`,
      [id]
    );
    if (!bRes.rows.length) throw new ApiError(404, 'Booking not found');
    const booking = bRes.rows[0];

    if (req.currentUser.role === 'student' && booking.user_id !== req.currentUser.id) {
      throw new ApiError(403, 'You can only cancel your own booking');
    }
    if (booking.state === 'cancelled') {
      throw new ApiError(400, 'Booking is already cancelled');
    }
    if (req.currentUser.role === 'student' && ['ongoing', 'completed'].includes(booking.event_status)) {
      throw new ApiError(400, 'Cannot cancel booking for an ongoing or completed event');
    }

    await client.query(`UPDATE bookings SET state = 'cancelled' WHERE id = $1`, [id]);
    const offered = await offerNextWaitlist(client, booking.event_id);

    await client.query('COMMIT');
    res.json({ success: true, data: { booking_id: id, state: 'cancelled', waitlist_offered: offered } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.createManualBooking = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { event_id, user_id, ticket_type_id } = req.body;

    if (req.currentUser.role === 'organizer') {
      const orgCheck = await client.query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [event_id, req.currentUser.id]);
      if (!orgCheck.rows.length) throw new ApiError(403, 'You are not assigned to this event');
    }

    await client.query('SELECT id FROM events WHERE id = $1 FOR UPDATE', [event_id]);
    const freeRes = await client.query('SELECT get_free_seats($1) AS free_seats', [event_id]);
    if (freeRes.rows[0].free_seats < 1) {
      throw new ApiError(409, 'Event is at full capacity');
    }

    const passCode = generatePassCode();
    const { rows } = await client.query(
      `INSERT INTO bookings (order_id, user_id, event_id, ticket_type_id, pass_code, state, is_manual)
       VALUES (NULL, $1, $2, $3, $4, 'booked', TRUE)
       RETURNING *`,
      [user_id, event_id, ticket_type_id, passCode]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return next(new ApiError(409, 'This person already has an active booking for this ticket type'));
    }
    next(err);
  } finally {
    client.release();
  }
};

exports.offerNextWaitlist = offerNextWaitlist;
