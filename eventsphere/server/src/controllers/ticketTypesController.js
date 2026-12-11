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
    const { id } = req.params;
    const { promo } = req.query;

    let includeHidden = req.currentUser && ['admin', 'organizer'].includes(req.currentUser.role);
    if (!includeHidden && promo) {
      const promoRes = await query('SELECT * FROM validate_promo($1, $2)', [id, promo]);
      if (promoRes.rows[0]?.is_valid && promoRes.rows[0]?.unlocks_hidden) {
        includeHidden = true;
      }
    }

    const { rows } = await query(
      `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining_count
       FROM ticket_types tt
       WHERE tt.event_id = $1 ${includeHidden ? '' : 'AND tt.is_hidden = FALSE'}
       ORDER BY tt.sort_order ASC, tt.price ASC`,
      [id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const {
      event_id,
      name,
      kind,
      price = 0,
      min_donation,
      max_donation,
      quantity_limit,
      per_order_limit = 5,
      sale_starts_at,
      sale_ends_at,
      is_hidden = false,
      sort_order = 0,
    } = req.body;

    await verifyEventAccess(req.currentUser, event_id);

    const { rows } = await query(
      `INSERT INTO ticket_types (
         event_id, name, kind, price, min_donation, max_donation,
         quantity_limit, per_order_limit, sale_starts_at, sale_ends_at, is_hidden, sort_order
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        event_id,
        name.trim(),
        kind,
        kind === 'free' ? 0 : price,
        min_donation ?? null,
        max_donation ?? null,
        quantity_limit,
        per_order_limit,
        sale_starts_at || null,
        sale_ends_at || null,
        Boolean(is_hidden),
        sort_order,
      ]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM ticket_types WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Ticket type not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    const { name, kind, price, min_donation, max_donation, quantity_limit, per_order_limit, sale_starts_at, sale_ends_at, is_hidden, sort_order } = req.body;
    const { rows } = await query(
      `UPDATE ticket_types
       SET name = COALESCE($1, name),
           kind = COALESCE($2, kind),
           price = COALESCE($3, price),
           min_donation = COALESCE($4, min_donation),
           max_donation = COALESCE($5, max_donation),
           quantity_limit = COALESCE($6, quantity_limit),
           per_order_limit = COALESCE($7, per_order_limit),
           sale_starts_at = COALESCE($8, sale_starts_at),
           sale_ends_at = COALESCE($9, sale_ends_at),
           is_hidden = COALESCE($10, is_hidden),
           sort_order = COALESCE($11, sort_order)
       WHERE id = $12
       RETURNING *`,
      [name ?? null, kind ?? null, price ?? null, min_donation ?? null, max_donation ?? null, quantity_limit ?? null, per_order_limit ?? null, sale_starts_at ?? null, sale_ends_at ?? null, is_hidden ?? null, sort_order ?? null, id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM ticket_types WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Ticket type not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    await query('DELETE FROM ticket_types WHERE id = $1', [id]);
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
