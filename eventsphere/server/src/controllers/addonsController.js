const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

async function verifyEventAccess(user, eventId) {
  if (user.role === 'admin') return;
  if (user.role !== 'organizer') throw new ApiError(403, 'Forbidden');
  const { rows } = await query('SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2', [eventId, user.id]);
  if (!rows.length) throw new ApiError(403, 'You are not assigned to this event');
}

exports.listByEvent = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM addons WHERE event_id = $1 ORDER BY price ASC', [req.params.id]);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { event_id, name, description, price = 0, stock = 0 } = req.body;
    await verifyEventAccess(req.currentUser, event_id);
    const { rows } = await query(
      'INSERT INTO addons (event_id, name, description, price, stock) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [event_id, name.trim(), description || null, price, stock]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM addons WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Add-on not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    const { name, description, price, stock } = req.body;
    const { rows } = await query(
      `UPDATE addons
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           stock = COALESCE($4, stock)
       WHERE id = $5
       RETURNING *`,
      [name ?? null, description ?? null, price ?? null, stock ?? null, id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM addons WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Add-on not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    await query('DELETE FROM addons WHERE id = $1', [id]);
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
