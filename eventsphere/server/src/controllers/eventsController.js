const { pool, query } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { getPagination, slugify, toCsv } = require('../utils/helpers');

const VALID_STATUS_TRANSITIONS = {
  draft: ['published', 'cancelled'],
  published: ['registration_open', 'registration_closed', 'ongoing', 'cancelled'],
  registration_open: ['registration_closed', 'ongoing', 'cancelled'],
  registration_closed: ['registration_open', 'ongoing', 'completed', 'cancelled'],
  ongoing: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

exports.listEvents = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { search, category, status, price, sort = 'date_asc', organizer_id, mine } = req.query;
    const params = [];
    const conditions = [];

    const isAdmin = req.currentUser?.role === 'admin';
    const isOrganizer = req.currentUser?.role === 'organizer';

    if (mine === 'true' && isOrganizer) {
      params.push(req.currentUser.id);
      conditions.push(`EXISTS (SELECT 1 FROM event_organizers eo WHERE eo.event_id = e.id AND eo.user_id = $${params.length})`);
    } else if (!isAdmin) {
      conditions.push(`e.status <> 'draft'`);
    }

    if (status) {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`(c.id::TEXT = $${params.length} OR LOWER(c.name) = LOWER($${params.length}))`);
    }
    if (organizer_id) {
      params.push(organizer_id);
      conditions.push(`e.organizer_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(e.title ILIKE $${params.length} OR e.description ILIKE $${params.length} OR v.name ILIKE $${params.length})`);
    }
    if (price === 'free') {
      conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.kind = 'free' AND tt.is_hidden = FALSE)`);
    } else if (price === 'paid') {
      conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.price > 0 AND tt.is_hidden = FALSE)`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderByMap = {
      date_asc: 'first_start ASC NULLS LAST',
      date_desc: 'first_start DESC NULLS LAST',
      price_asc: 'min_price ASC NULLS LAST',
      price_desc: 'min_price DESC NULLS LAST',
      popular: 'booked_count DESC',
      newest: 'e.created_at DESC',
    };
    const orderBy = orderByMap[sort] || orderByMap.date_asc;

    const countRes = await query(
      `SELECT COUNT(*)::INT AS total
       FROM events e
       JOIN categories c ON c.id = e.category_id
       JOIN venues v ON v.id = e.venue_id
       ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT
         e.*,
         c.name AS category_name,
         v.name AS venue_name,
         v.city AS venue_city,
         v.is_online,
         o.name AS organizer_name,
         o.slug AS organizer_slug,
         (SELECT MIN(ed.starts_at) FROM event_dates ed WHERE ed.event_id = e.id) AS first_start,
         (SELECT MAX(ed.ends_at) FROM event_dates ed WHERE ed.event_id = e.id) AS last_end,
         (SELECT MIN(tt.price) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_hidden = FALSE) AS min_price,
         COALESCE(ebs.booked_count, 0) AS booked_count,
         COALESCE(ebs.free_seats, e.capacity) AS free_seats,
         COALESCE(ebs.fill_percentage, 0) AS fill_percentage
       FROM events e
       JOIN categories c ON c.id = e.category_id
       JOIN venues v ON v.id = e.venue_id
       JOIN organizers o ON o.id = e.organizer_id
       LEFT JOIN event_booking_summary ebs ON ebs.event_id = e.id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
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

exports.getEventByIdOrSlug = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    const { rows } = await query(
      `SELECT
         e.*,
         c.name AS category_name,
         v.name AS venue_name,
         v.address AS venue_address,
         v.city AS venue_city,
         v.is_online,
         v.meeting_link,
         o.name AS organizer_name,
         o.slug AS organizer_slug,
         o.bio AS organizer_bio,
         o.logo_url AS organizer_logo,
         o.contact_email AS organizer_email,
         COALESCE(ebs.booked_count, 0) AS booked_count,
         COALESCE(ebs.waitlisted_count, 0) AS waitlisted_count,
         COALESCE(ebs.free_seats, e.capacity) AS free_seats,
         COALESCE(ebs.fill_percentage, 0) AS fill_percentage
       FROM events e
       JOIN categories c ON c.id = e.category_id
       JOIN venues v ON v.id = e.venue_id
       JOIN organizers o ON o.id = e.organizer_id
       LEFT JOIN event_booking_summary ebs ON ebs.event_id = e.id
       WHERE ${isUuid ? 'e.id = $1' : 'e.slug = $1'}`,
      [idOrSlug]
    );

    if (!rows.length) throw new ApiError(404, 'Event not found');
    const event = rows[0];

    if (event.status === 'draft' && req.currentUser?.role !== 'admin') {
      throw new ApiError(404, 'Event not found');
    }

    const [datesRes, ticketsRes, addonsRes, questionsRes, organizersRes] = await Promise.all([
      query('SELECT * FROM event_dates WHERE event_id = $1 ORDER BY starts_at ASC', [event.id]),
      query(
        `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining_count
         FROM ticket_types tt
         WHERE tt.event_id = $1 AND tt.is_hidden = FALSE
         ORDER BY tt.sort_order ASC, tt.price ASC`,
        [event.id]
      ),
      query('SELECT * FROM addons WHERE event_id = $1 ORDER BY price ASC', [event.id]),
      query('SELECT * FROM registration_questions WHERE event_id = $1 ORDER BY sort_order ASC', [event.id]),
      query(
        `SELECT u.id, u.name, u.email, u.department
         FROM event_organizers eo
         JOIN users u ON u.id = eo.user_id
         WHERE eo.event_id = $1`,
        [event.id]
      ),
    ]);

    res.json({
      success: true,
      data: {
        ...event,
        dates: datesRes.rows,
        ticket_types: ticketsRes.rows,
        addons: addonsRes.rows,
        questions: questionsRes.rows,
        assigned_organizers: organizersRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createEvent = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const {
      organizer_id,
      category_id,
      venue_id,
      title,
      description,
      banner_url,
      lineup,
      schedule,
      status = 'draft',
      capacity,
      registration_deadline,
      is_multi_date = false,
      dates = [],
    } = req.body;

    let orgId = organizer_id;
    if (!orgId) {
      const orgRes = await client.query('SELECT id FROM organizers LIMIT 1');
      orgId = orgRes.rows[0]?.id;
    }

    const slug = `${slugify(title)}-${Date.now().toString().slice(-4)}`;
    const { rows } = await client.query(
      `INSERT INTO events (
         organizer_id, category_id, venue_id, title, slug, description,
         banner_url, lineup, schedule, status, capacity, registration_deadline,
         is_multi_date, created_by
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [
        orgId,
        category_id,
        venue_id,
        title.trim(),
        slug,
        description,
        banner_url || null,
        lineup || null,
        schedule || null,
        status,
        capacity,
        registration_deadline || null,
        Boolean(is_multi_date || dates.length > 1),
        req.currentUser.id,
      ]
    );
    const event = rows[0];

    if (dates.length > 0) {
      for (const d of dates) {
        await client.query(
          'INSERT INTO event_dates (event_id, starts_at, ends_at, capacity) VALUES ($1, $2, $3, $4)',
          [event.id, d.starts_at, d.ends_at, d.capacity || capacity]
        );
      }
    } else {
      const start = new Date(Date.now() + 7 * 86400000);
      const end = new Date(start.getTime() + 4 * 3600000);
      await client.query(
        'INSERT INTO event_dates (event_id, starts_at, ends_at, capacity) VALUES ($1, $2, $3, $4)',
        [event.id, start.toISOString(), end.toISOString(), capacity]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: event });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isAdmin = req.currentUser.role === 'admin';

    if (!isAdmin) {
      // Organizer: verify assigned and restrict editable fields
      const assignRes = await query(
        'SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2',
        [id, req.currentUser.id]
      );
      if (!assignRes.rows.length) {
        throw new ApiError(403, 'You are not assigned to this event');
      }

      const { description, venue_id, capacity, lineup, schedule } = req.body;
      if (capacity !== undefined) {
        const bRes = await query(
          "SELECT COUNT(*)::INT AS cnt FROM bookings WHERE event_id = $1 AND state <> 'cancelled'",
          [id]
        );
        if (bRes.rows[0].cnt > 0) {
          throw new ApiError(403, 'Organizers cannot change capacity after bookings exist');
        }
      }

      const { rows } = await query(
        `UPDATE events
         SET description = COALESCE($1, description),
             venue_id = COALESCE($2, venue_id),
             capacity = COALESCE($3, capacity),
             lineup = COALESCE($4, lineup),
             schedule = COALESCE($5, schedule)
         WHERE id = $6
         RETURNING *`,
        [description || null, venue_id || null, capacity || null, lineup || null, schedule || null, id]
      );
      if (!rows.length) throw new ApiError(404, 'Event not found');
      return res.json({ success: true, data: rows[0] });
    }

    // Admin full update
    const {
      category_id,
      venue_id,
      title,
      description,
      banner_url,
      lineup,
      schedule,
      capacity,
      registration_deadline,
      is_multi_date,
    } = req.body;

    const { rows } = await query(
      `UPDATE events
       SET category_id = COALESCE($1, category_id),
           venue_id = COALESCE($2, venue_id),
           title = COALESCE($3, title),
           description = COALESCE($4, description),
           banner_url = COALESCE($5, banner_url),
           lineup = COALESCE($6, lineup),
           schedule = COALESCE($7, schedule),
           capacity = COALESCE($8, capacity),
           registration_deadline = COALESCE($9, registration_deadline),
           is_multi_date = COALESCE($10, is_multi_date)
       WHERE id = $11
       RETURNING *`,
      [
        category_id || null,
        venue_id || null,
        title || null,
        description || null,
        banner_url || null,
        lineup || null,
        schedule || null,
        capacity || null,
        registration_deadline || null,
        is_multi_date ?? null,
        id,
      ]
    );
    if (!rows.length) throw new ApiError(404, 'Event not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.updateEventStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const currentRes = await query('SELECT status FROM events WHERE id = $1', [id]);
    if (!currentRes.rows.length) throw new ApiError(404, 'Event not found');

    const currentStatus = currentRes.rows[0].status;
    if (currentStatus === status) {
      return res.json({ success: true, data: currentRes.rows[0] });
    }

    const allowed = VALID_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(status)) {
      throw new ApiError(400, `Cannot transition event status from "${currentStatus}" to "${status}"`);
    }

    const { rows } = await query('UPDATE events SET status = $1 WHERE id = $2 RETURNING *', [status, id]);
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.duplicateEvent = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    const origRes = await client.query('SELECT * FROM events WHERE id = $1', [id]);
    if (!origRes.rows.length) throw new ApiError(404, 'Event not found');
    const orig = origRes.rows[0];

    const newSlug = `${orig.slug}-copy-${Date.now().toString().slice(-4)}`;
    const copyRes = await client.query(
      `INSERT INTO events (
         organizer_id, category_id, venue_id, title, slug, description,
         banner_url, lineup, schedule, status, capacity, registration_deadline,
         is_multi_date, created_by
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft',$10,$11,$12,$13)
       RETURNING *`,
      [
        orig.organizer_id,
        orig.category_id,
        orig.venue_id,
        `${orig.title} (Copy)`,
        newSlug,
        orig.description,
        orig.banner_url,
        orig.lineup,
        orig.schedule,
        orig.capacity,
        orig.registration_deadline,
        orig.is_multi_date,
        req.currentUser.id,
      ]
    );
    const newEvent = copyRes.rows[0];

    await client.query(
      `INSERT INTO event_dates (event_id, starts_at, ends_at, capacity)
       SELECT $1, starts_at, ends_at, capacity FROM event_dates WHERE event_id = $2`,
      [newEvent.id, id]
    );

    await client.query(
      `INSERT INTO ticket_types (event_id, name, kind, price, min_donation, max_donation, quantity_limit, per_order_limit, sale_starts_at, sale_ends_at, is_hidden, sort_order)
       SELECT $1, name, kind, price, min_donation, max_donation, quantity_limit, per_order_limit, sale_starts_at, sale_ends_at, is_hidden, sort_order
       FROM ticket_types WHERE event_id = $2`,
      [newEvent.id, id]
    );

    await client.query(
      `INSERT INTO registration_questions (event_id, question_text, question_type, options, is_required, sort_order)
       SELECT $1, question_text, question_type, options, is_required, sort_order
       FROM registration_questions WHERE event_id = $2`,
      [newEvent.id, id]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: newEvent });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query('DELETE FROM events WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new ApiError(404, 'Event not found');
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};

exports.assignOrganizer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;
    const userRes = await query("SELECT id, role FROM users WHERE id = $1 AND role IN ('organizer', 'admin')", [user_id]);
    if (!userRes.rows.length) throw new ApiError(400, 'User must have organizer or admin role');

    await query(
      'INSERT INTO event_organizers (event_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [id, user_id]
    );
    res.status(201).json({ success: true, data: { event_id: id, user_id } });
  } catch (err) {
    next(err);
  }
};

exports.removeOrganizer = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    await query('DELETE FROM event_organizers WHERE event_id = $1 AND user_id = $2', [id, userId]);
    res.json({ success: true, data: { event_id: id, user_id: userId } });
  } catch (err) {
    next(err);
  }
};

exports.getEventAttendees = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { search = '', format } = req.query;

    const { rows } = await query(
      `SELECT
         ged.booking_id,
         ged.pass_code,
         ged.booking_state,
         ged.is_manual,
         ged.booked_at,
         ged.user_id,
         ged.guest_name,
         ged.guest_email,
         ged.department,
         ged.year_of_study,
         ged.ticket_name,
         ged.ticket_kind,
         ged.ticket_price,
         ged.checkin_state,
         ged.checked_in_at,
         o.pay_state
       FROM guest_event_details ged
       LEFT JOIN orders o ON o.id = ged.order_id
       WHERE ged.event_id = $1
         AND ($2 = '' OR ged.guest_name ILIKE $2 OR ged.guest_email ILIKE $2 OR ged.pass_code ILIKE $2)
       ORDER BY ged.booked_at DESC`,
      [id, search.trim() ? `%${search.trim()}%` : '']
    );

    if (format === 'csv') {
      const csv = toCsv(rows, [
        { key: 'pass_code', label: 'Pass Code' },
        { key: 'guest_name', label: 'Name' },
        { key: 'guest_email', label: 'Email' },
        { key: 'department', label: 'Department' },
        { key: 'ticket_name', label: 'Ticket' },
        { key: 'booking_state', label: 'Status' },
        { key: 'checkin_state', label: 'Check-In' },
        { key: 'booked_at', label: 'Booked At' },
      ]);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="attendees-${id}.csv"`);
      return res.send(csv);
    }

    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.getEventStats = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [statsRes, ticketsRes, checkinRes] = await Promise.all([
      query('SELECT * FROM get_event_booking_stats($1)', [id]),
      query('SELECT * FROM ticket_sales_summary WHERE event_id = $1 ORDER BY ticket_name', [id]),
      query('SELECT * FROM event_checkin_summary WHERE event_id = $1', [id]),
    ]);

    res.json({
      success: true,
      data: {
        summary: statsRes.rows[0] || {},
        tickets: ticketsRes.rows,
        checkins: checkinRes.rows[0] || { expected_count: 0, in_count: 0, out_count: 0, turnout_percentage: 0 },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getEventDates = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM event_dates WHERE event_id = $1 ORDER BY starts_at ASC', [req.params.id]);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.addEventDate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { starts_at, ends_at, capacity } = req.body;
    const { rows } = await query(
      'INSERT INTO event_dates (event_id, starts_at, ends_at, capacity) VALUES ($1, $2, $3, $4) RETURNING *',
      [id, starts_at, ends_at, capacity]
    );
    await query(
      'UPDATE events SET is_multi_date = (SELECT COUNT(*) > 1 FROM event_dates WHERE event_id = $1) WHERE id = $1',
      [id]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.updateEventDate = async (req, res, next) => {
  try {
    const { id, dateId } = req.params;
    const { starts_at, ends_at, capacity } = req.body;
    const { rows } = await query(
      `UPDATE event_dates
       SET starts_at = COALESCE($1, starts_at),
           ends_at = COALESCE($2, ends_at),
           capacity = COALESCE($3, capacity)
       WHERE id = $4 AND event_id = $5
       RETURNING *`,
      [starts_at || null, ends_at || null, capacity || null, dateId, id]
    );
    if (!rows.length) throw new ApiError(404, 'Event date not found');
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.deleteEventDate = async (req, res, next) => {
  try {
    const { id, dateId } = req.params;
    const { rows } = await query('DELETE FROM event_dates WHERE id = $1 AND event_id = $2 RETURNING id', [dateId, id]);
    if (!rows.length) throw new ApiError(404, 'Event date not found');
    res.json({ success: true, data: { id: dateId } });
  } catch (err) {
    next(err);
  }
};
