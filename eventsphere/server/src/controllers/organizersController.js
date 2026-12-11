const { query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');

exports.getBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const orgRes = await query('SELECT * FROM organizers WHERE slug = $1', [slug]);
    if (!orgRes.rows.length) throw new ApiError(404, 'Organizer not found');
    const organizer = orgRes.rows[0];

    const eventsRes = await query(
      `SELECT e.*, c.name AS category_name, v.name AS venue_name,
              (SELECT MIN(ed.starts_at) FROM event_dates ed WHERE ed.event_id = e.id) AS first_start,
              (SELECT MIN(tt.price) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_hidden = FALSE) AS min_price,
              COALESCE(ebs.booked_count, 0) AS booked_count,
              COALESCE(ebs.free_seats, e.capacity) AS free_seats
       FROM events e
       JOIN categories c ON c.id = e.category_id
       JOIN venues v ON v.id = e.venue_id
       LEFT JOIN event_booking_summary ebs ON ebs.event_id = e.id
       WHERE e.organizer_id = $1 AND e.status <> 'draft'
       ORDER BY first_start ASC`,
      [organizer.id]
    );

    res.json({ success: true, data: { ...organizer, events: eventsRes.rows } });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, bio, logo_url, contact_email } = req.body;
    const { rows } = await query(
      `UPDATE organizers
       SET name = COALESCE($1, name),
           bio = COALESCE($2, bio),
           logo_url = COALESCE($3, logo_url),
           contact_email = COALESCE($4, contact_email)
       WHERE id = $5 RETURNING *`,
      [name ?? null, bio ?? null, logo_url ?? null, contact_email ?? null, id]
    );
    if (!rows.length) throw new ApiError(404, 'Organizer not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};
