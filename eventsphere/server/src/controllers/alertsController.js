const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

exports.getMyAlerts = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT a.*, e.title AS event_title, e.slug AS event_slug
       FROM alerts a
       LEFT JOIN events e ON e.id = a.related_event_id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC
       LIMIT 50`,
      [req.currentUser.id]
    );
    const unreadCount = rows.filter((r) => !r.is_read).length;
    res.json({ success: true, data: { alerts: rows, unread_count: unreadCount } });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const { rows } = await query(
      'UPDATE alerts SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
      [req.params.id, req.currentUser.id]
    );
    if (!rows.length) throw new ApiError(404, 'Alert not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await query('UPDATE alerts SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [req.currentUser.id]);
    res.json({ success: true, data: { updated: true } });
  } catch (err) {
    next(err);
  }
};

exports.broadcastToEvent = async (req, res, next) => {
  try {
    const { event_id, title, message } = req.body;
    if (req.currentUser.role === 'organizer') {
      const orgCheck = await query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [event_id, req.currentUser.id]);
      if (!orgCheck.rows.length) throw new ApiError(403, 'You are not assigned to this event');
    }

    const { rows } = await query(
      `INSERT INTO alerts (user_id, title, message, type, related_event_id)
       SELECT DISTINCT b.user_id, $1, $2, 'broadcast', $3
       FROM bookings b
       WHERE b.event_id = $3 AND b.state IN ('booked', 'attended')
       RETURNING id`,
      [title.trim(), message.trim(), event_id]
    );
    res.status(201).json({ success: true, data: { sent_count: rows.length } });
  } catch (err) {
    next(err);
  }
};
