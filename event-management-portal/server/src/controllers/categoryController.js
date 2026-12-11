const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/categories (public)
const getCategories = asyncHandler(async (req, res) => {
  const { rows } = await query(`
    SELECT
      c.id,
      c.category_name,
      c.description,
      c.color,
      c.created_at,
      COUNT(e.id)::INT AS event_count
    FROM categories c
    LEFT JOIN events e ON e.category_id = c.id
    GROUP BY c.id
    ORDER BY c.category_name ASC
  `);

  res.json({ success: true, data: rows });
});

// POST /api/categories (admin)
const createCategory = asyncHandler(async (req, res) => {
  const { category_name, description, color } = req.body;

  const { rows } = await query(
    `INSERT INTO categories (category_name, description, color)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [category_name.trim(), description || null, color || '#4F46E5']
  );

  res.status(201).json({ success: true, data: rows[0] });
});

// PUT /api/categories/:id (admin)
const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { category_name, description, color } = req.body;

  const { rows } = await query(
    `UPDATE categories
     SET category_name = COALESCE($1, category_name),
         description = $2,
         color = COALESCE($3, color)
     WHERE id = $4
     RETURNING *`,
    [category_name ? category_name.trim() : null, description || null, color || null, id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Category not found');
  }

  res.json({ success: true, data: rows[0] });
});

// DELETE /api/categories/:id (admin — blocked if in use)
const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const checkRes = await query('SELECT COUNT(*)::INT AS cnt FROM events WHERE category_id = $1', [id]);
  const eventCount = checkRes.rows[0].cnt;

  if (eventCount > 0) {
    throw new ApiError(400, `Category is in use by ${eventCount} events, reassign them first`);
  }

  const { rows } = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
  if (rows.length === 0) {
    throw new ApiError(404, 'Category not found');
  }

  res.json({ success: true, data: { message: 'Category deleted successfully' } });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
