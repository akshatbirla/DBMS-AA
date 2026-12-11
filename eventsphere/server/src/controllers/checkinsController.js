const { pool, query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

async function verifyEventAccess(user, eventId) {
  if (user.role === 'admin') return;
  if (user.role !== 'organizer') throw new ApiError(403, 'Forbidden');
  const { rows } = await query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [eventId, user.id]);
  if (!rows.length) throw new ApiError(403, 'You are not assigned to this event');
}

exports.getEventCheckins = async (req, res, next) => {
  try {
    const { id } = req.params;
    await verifyEventAccess(req.currentUser, id);

    const [guestsRes, summaryRes] = await Promise.all([
      query(
        `SELECT ged.*, c.id AS checkin_id
         FROM guest_event_details ged
         LEFT JOIN checkins c ON c.booking_id = ged.booking_id
         WHERE ged.event_id = $1 AND ged.booking_state <> 'cancelled'
         ORDER BY ged.guest_name ASC`,
        [id]
      ),
      query('SELECT * FROM event_checkin_summary WHERE event_id = $1', [id]),
    ]);

    res.json({
      success: true,
      data: {
        summary: summaryRes.rows[0] || { expected_count: 0, in_count: 0, out_count: 0, attended_count: 0, turnout_percentage: 0 },
        guests: guestsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.scanPassCode = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { pass_code, event_id } = req.body;

    await verifyEventAccess(req.currentUser, event_id);

    const bRes = await client.query(
      `SELECT b.*, u.name AS guest_name
       FROM bookings b
       JOIN users u ON u.id = b.user_id
       WHERE UPPER(b.pass_code) = UPPER(TRIM($1))`,
      [pass_code]
    );

    if (!bRes.rows.length) {
      throw new ApiError(404, `No pass found with code "${pass_code}"`);
    }
    const booking = bRes.rows[0];

    if (booking.event_id !== event_id) {
      throw new ApiError(400, `Pass "${booking.pass_code}" belongs to a different event`);
    }
    if (!['booked', 'attended'].includes(booking.state)) {
      throw new ApiError(400, `Cannot check in pass with state "${booking.state}"`);
    }

    const existingCheckin = await client.query('SELECT * FROM checkins WHERE booking_id = $1 FOR UPDATE', [booking.id]);

    let result;
    let actionMessage;
    if (!existingCheckin.rows.length) {
      const insRes = await client.query(
        `INSERT INTO checkins (booking_id, event_id, state, checked_in_at, checked_by)
         VALUES ($1, $2, 'in', NOW(), $3)
         RETURNING *`,
        [booking.id, event_id, req.currentUser.id]
      );
      await client.query(`UPDATE bookings SET state = 'attended' WHERE id = $1`, [booking.id]);
      result = insRes.rows[0];
      actionMessage = `${booking.guest_name} checked IN`;
    } else {
      const current = existingCheckin.rows[0];
      const nextState = current.state === 'in' ? 'out' : 'in';
      const updRes = await client.query(
        `UPDATE checkins
         SET state = $1,
             checked_in_at = CASE WHEN $1 = 'in' THEN NOW() ELSE checked_in_at END,
             checked_out_at = CASE WHEN $1 = 'out' THEN NOW() ELSE checked_out_at END,
             checked_by = $2
         WHERE id = $3
         RETURNING *`,
        [nextState, req.currentUser.id, current.id]
      );
      result = updRes.rows[0];
      actionMessage = `${booking.guest_name} toggled to ${nextState.toUpperCase()}`;
    }

    await client.query('COMMIT');
    res.json({ success: true, message: actionMessage, data: result });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.toggleCheckin = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params; // booking_id or checkin_id
    const { event_id } = req.body;

    if (event_id) {
      await verifyEventAccess(req.currentUser, event_id);
    }

    // Try finding by checkin id first, then by booking_id
    let existing = await client.query('SELECT * FROM checkins WHERE id = $1 OR booking_id = $1 FOR UPDATE', [id]);

    if (!existing.rows.length) {
      // Create checkin for booking_id
      const bRes = await client.query('SELECT * FROM bookings WHERE id = $1', [id]);
      if (!bRes.rows.length) throw new ApiError(404, 'Booking not found');
      const booking = bRes.rows[0];
      await verifyEventAccess(req.currentUser, booking.event_id);

      const insRes = await client.query(
        `INSERT INTO checkins (booking_id, event_id, state, checked_in_at, checked_by)
         VALUES ($1, $2, 'in', NOW(), $3) RETURNING *`,
        [booking.id, booking.event_id, req.currentUser.id]
      );
      await client.query(`UPDATE bookings SET state = 'attended' WHERE id = $1`, [booking.id]);
      await client.query('COMMIT');
      return res.json({ success: true, data: insRes.rows[0] });
    }

    const current = existing.rows[0];
    await verifyEventAccess(req.currentUser, current.event_id);
    const nextState = current.state === 'in' ? 'out' : 'in';

    const updRes = await client.query(
      `UPDATE checkins
       SET state = $1,
           checked_in_at = CASE WHEN $1 = 'in' THEN NOW() ELSE checked_in_at END,
           checked_out_at = CASE WHEN $1 = 'out' THEN NOW() ELSE checked_out_at END,
           checked_by = $2
       WHERE id = $3 RETURNING *`,
      [nextState, req.currentUser.id, current.id]
    );
    await client.query('COMMIT');
    res.json({ success: true, data: updRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};
