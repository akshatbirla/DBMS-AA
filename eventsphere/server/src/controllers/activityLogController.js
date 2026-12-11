const { query } = require('../config/db');
const { getPagination } = require('../utils/helpers');

exports.list = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const countRes = await query('SELECT COUNT(*)::INT AS total FROM activity_log');
    const total = countRes.rows[0].total;

    const { rows } = await query(
      `SELECT al.*, u.name AS actor_name, u.role AS actor_role
       FROM activity_log al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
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
