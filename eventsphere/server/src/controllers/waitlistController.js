const { pool, query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { generatePassCode } = require('../utils/helpers');

exports.joinWaitlist = async (req, res, next) => {
  try {
    const { event_id, ticket_type_id, quantity = 1 } = req.body;
    const { rows } = await query(
      `INSERT INTO waitlist_entries (user_id, event_id, ticket_type_id, quantity, state)
       VALUES ($1, $2, $3, $4, 'waiting')
       RETURNING *`,
      [req.currentUser.id, event_id, ticket_type_id, quantity]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.getMyWaitlist = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT w.*, e.title AS event_title, e.slug AS event_slug, tt.name AS ticket_name, tt.price AS ticket_price
       FROM waitlist_entries w
       JOIN events e ON e.id = w.event_id
       JOIN ticket_types tt ON tt.id = w.ticket_type_id
       WHERE w.user_id = $1
       ORDER BY w.created_at DESC`,
      [req.currentUser.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.leaveWaitlist = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `UPDATE waitlist_entries SET state = 'cancelled' WHERE id = $1 AND user_id = $2 RETURNING *`,
      [id, req.currentUser.id]
    );
    if (!rows.length) throw new ApiError(404, 'Waitlist entry not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.acceptOffer = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    const wlRes = await client.query(
      'SELECT * FROM waitlist_entries WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [id, req.currentUser.id]
    );
    if (!wlRes.rows.length) throw new ApiError(404, 'Waitlist entry not found');
    const entry = wlRes.rows[0];

    if (entry.state !== 'offered') {
      throw new ApiError(400, 'This waitlist entry is not currently offered');
    }

    await client.query('SELECT id FROM events WHERE id = $1 FOR UPDATE', [entry.event_id]);
    const freeRes = await client.query('SELECT get_free_seats($1) AS free_seats', [entry.event_id]);
    if (freeRes.rows[0].free_seats < 1) {
      throw new ApiError(409, 'No seats available to convert waitlist offer');
    }

    const ttRes = await client.query('SELECT * FROM ticket_types WHERE id = $1', [entry.ticket_type_id]);
    const tt = ttRes.rows[0];
    const subtotal = Number(tt.price);

    const taxSettingRes = await client.query("SELECT value FROM settings WHERE key = 'tax_percent'");
    const taxPercent = Number(taxSettingRes.rows[0]?.value || 0);
    const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
    const total = Number((subtotal + taxAmount).toFixed(2));

    const orderRes = await client.query(
      `INSERT INTO orders (user_id, event_id, subtotal, discount_amount, tax_amount, total, pay_state)
       VALUES ($1, $2, $3, 0, $4, $5, $6) RETURNING *`,
      [req.currentUser.id, entry.event_id, subtotal, taxAmount, total, total > 0 ? 'pending' : 'paid']
    );
    const order = orderRes.rows[0];

    await client.query(
      `INSERT INTO order_items (order_id, ticket_type_id, quantity, unit_price, line_total)
       VALUES ($1, $2, 1, $3, $3)`,
      [order.id, tt.id, subtotal]
    );

    const passCode = generatePassCode();
    const bRes = await client.query(
      `INSERT INTO bookings (order_id, user_id, event_id, ticket_type_id, pass_code, state, is_manual)
       VALUES ($1, $2, $3, $4, $5, 'booked', FALSE) RETURNING *`,
      [order.id, req.currentUser.id, entry.event_id, tt.id, passCode]
    );

    await client.query(`UPDATE waitlist_entries SET state = 'converted' WHERE id = $1`, [id]);
    await client.query('COMMIT');

    res.status(201).json({ success: true, data: { order, booking: bRes.rows[0] } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};
