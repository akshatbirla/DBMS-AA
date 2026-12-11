const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

exports.list = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.*, COUNT(e.id)::INT AS event_count
       FROM categories c
       LEFT JOIN events e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const { rows } = await query(
      'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *',
      [name.trim(), description || null]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const { rows } = await query(
      `UPDATE categories SET name = COALESCE($1, name), description = COALESCE($2, description) WHERE id = $3 RETURNING *`,
      [name ?? null, description ?? null, id]
    );
    if (!rows.length) throw new ApiError(404, 'Category not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new ApiError(404, 'Category not found');
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
