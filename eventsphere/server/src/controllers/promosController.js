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
    await verifyEventAccess(req.currentUser, req.params.id);
    const { rows } = await query('SELECT * FROM promo_codes WHERE event_id = $1 ORDER BY created_at DESC', [req.params.id]);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.validateCode = async (req, res, next) => {
  try {
    const { event_id, code } = req.body;
    const { rows } = await query('SELECT * FROM validate_promo($1, $2)', [event_id, code]);
    const result = rows[0];
    if (!result || !result.is_valid) {
      return res.status(400).json({ success: false, message: result?.reason || 'Invalid promo code' });
    }

    let unlockedTickets = [];
    if (result.unlocks_hidden) {
      const tRes = await query(
        `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining_count
         FROM ticket_types tt
         WHERE tt.event_id = $1 AND tt.is_hidden = TRUE`,
        [event_id]
      );
      unlockedTickets = tRes.rows;
    }

    res.json({ success: true, data: { ...result, unlocked_tickets: unlockedTickets } });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { event_id, code, discount_type, discount_value, max_uses = 100, expires_at, unlocks_hidden = false, is_active = true } = req.body;
    await verifyEventAccess(req.currentUser, event_id);

    const { rows } = await query(
      `INSERT INTO promo_codes (event_id, code, discount_type, discount_value, max_uses, expires_at, unlocks_hidden, is_active)
       VALUES ($1, UPPER(TRIM($2)), $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [event_id, code, discount_type, discount_value, max_uses, expires_at || null, Boolean(unlocks_hidden), Boolean(is_active)]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM promo_codes WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Promo code not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    const { discount_type, discount_value, max_uses, expires_at, unlocks_hidden, is_active } = req.body;
    const { rows } = await query(
      `UPDATE promo_codes
       SET discount_type = COALESCE($1, discount_type),
           discount_value = COALESCE($2, discount_value),
           max_uses = COALESCE($3, max_uses),
           expires_at = COALESCE($4, expires_at),
           unlocks_hidden = COALESCE($5, unlocks_hidden),
           is_active = COALESCE($6, is_active)
       WHERE id = $7
       RETURNING *`,
      [discount_type ?? null, discount_value ?? null, max_uses ?? null, expires_at ?? null, unlocks_hidden ?? null, is_active ?? null, id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM promo_codes WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Promo code not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    await query('DELETE FROM promo_codes WHERE id = $1', [id]);
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
