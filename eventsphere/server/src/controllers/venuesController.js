const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

exports.list = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM venues ORDER BY name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, address, city, capacity, is_online = false, meeting_link } = req.body;
    const { rows } = await query(
      `INSERT INTO venues (name, address, city, capacity, is_online, meeting_link)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name.trim(), address || null, city || null, capacity, Boolean(is_online), meeting_link || null]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, address, city, capacity, is_online, meeting_link } = req.body;
    const { rows } = await query(
      `UPDATE venues
       SET name = COALESCE($1, name),
           address = COALESCE($2, address),
           city = COALESCE($3, city),
           capacity = COALESCE($4, capacity),
           is_online = COALESCE($5, is_online),
           meeting_link = COALESCE($6, meeting_link)
       WHERE id = $7 RETURNING *`,
      [name ?? null, address ?? null, city ?? null, capacity ?? null, is_online ?? null, meeting_link ?? null, id]
    );
    if (!rows.length) throw new ApiError(404, 'Venue not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query('DELETE FROM venues WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new ApiError(404, 'Venue not found');
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
