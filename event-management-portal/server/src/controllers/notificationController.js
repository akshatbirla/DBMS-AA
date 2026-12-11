const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/notifications/my
const getMyNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  const [countRes, unreadRes, rowsRes] = await Promise.all([
    query('SELECT COUNT(*)::INT AS total FROM notifications WHERE user_id = $1', [req.user.id]),
    query('SELECT COUNT(*)::INT AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE', [
      req.user.id,
    ]),
    query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    ),
  ]);

  const total = countRes.rows[0].total;

  res.json({
    success: true,
    data: rowsRes.rows,
    unreadCount: unreadRes.rows[0].unread,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// PUT /api/notifications/:id/read
const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `UPDATE notifications SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [id, req.user.id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Notification not found');
  }

  res.json({ success: true, data: rows[0] });
});

// PUT /api/notifications/read-all
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [
    req.user.id,
  ]);
  res.json({ success: true, data: { message: 'All notifications marked as read' } });
});

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
