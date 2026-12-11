const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const PUBLIC_STATUSES = ['published', 'registration_open', 'registration_closed', 'ongoing', 'completed'];

const isOrganizerAssigned = async (eventId, userId) => {
  const { rows } = await query(
    'SELECT id FROM event_organizers WHERE event_id = $1 AND organizer_id = $2',
    [eventId, userId]
  );
  return rows.length > 0;
};

// GET /api/events (public list; admin can pass ?includeAll=true)
const getEvents = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;

  const search = (req.query.search || '').trim();
  const category = (req.query.category || '').trim();
  const status = (req.query.status || '').trim();
  const date = (req.query.date || '').trim();
  const sort = (req.query.sort || 'date_asc').trim();
  const isAdminView = req.user?.role === 'admin' && req.query.includeAll === 'true';

  const conditions = [];
  const params = [];

  if (!isAdminView) {
    conditions.push(`e.status = ANY($${params.length + 1})`);
    params.push(PUBLIC_STATUSES);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(e.title ILIKE $${params.length} OR e.venue ILIKE $${params.length} OR e.description ILIKE $${params.length})`);
  }

  if (category) {
    params.push(category);
    conditions.push(`e.category_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }

  if (date) {
    params.push(date);
    conditions.push(`e.event_date = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'e.event_date ASC, e.start_time ASC';
  if (sort === 'date_desc') orderBy = 'e.event_date DESC, e.start_time DESC';
  if (sort === 'title') orderBy = 'e.title ASC';

  const countRes = await query(`SELECT COUNT(*)::INT AS total FROM events e ${whereClause}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT
       e.*,
       c.category_name,
       c.color AS category_color,
       get_available_seats(e.id) AS available_seats,
       (
         SELECT COUNT(*)::INT
         FROM registrations r
         WHERE r.event_id = e.id AND r.registration_status IN ('registered', 'attended', 'absent')
       ) AS active_registrations
     FROM events e
     INNER JOIN categories c ON c.id = e.category_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/events/organizer/assigned (organizer only)
const getOrganizerEvents = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;

  const countRes = await query(
    'SELECT COUNT(*)::INT AS total FROM event_organizers WHERE organizer_id = $1',
    [req.user.id]
  );
  const total = countRes.rows[0].total;

  const { rows } = await query(
    `SELECT
       e.*,
       c.category_name,
       c.color AS category_color,
       get_available_seats(e.id) AS available_seats,
       (
         SELECT COUNT(*)::INT
         FROM registrations r
         WHERE r.event_id = e.id AND r.registration_status IN ('registered', 'attended', 'absent')
       ) AS active_registrations
     FROM events e
     INNER JOIN event_organizers eo ON eo.event_id = e.id
     INNER JOIN categories c ON c.id = e.category_id
     WHERE eo.organizer_id = $1
     ORDER BY e.event_date ASC
     LIMIT $2 OFFSET $3`,
    [req.user.id, limit, offset]
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/events/:id (public, with draft/cancelled hidden from non-admin/non-assigned)
const getEventById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { rows } = await query(
    `SELECT
       e.*,
       c.category_name,
       c.color AS category_color,
       u.full_name AS creator_name,
       get_available_seats(e.id) AS available_seats
     FROM events e
     INNER JOIN categories c ON c.id = e.category_id
     INNER JOIN users u ON u.id = e.created_by
     WHERE e.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Event not found');
  }

  const event = rows[0];

  const isPublic = PUBLIC_STATUSES.includes(event.status);
  const isAdmin = req.user?.role === 'admin';
  const isAssigned = req.user?.role === 'organizer' && (await isOrganizerAssigned(id, req.user.id));

  if (!isPublic && !isAdmin && !isAssigned) {
    throw new ApiError(404, 'Event not found');
  }

  const [statsRes, organizersRes] = await Promise.all([
    query('SELECT * FROM get_event_registration_stats($1)', [id]),
    query(
      `SELECT u.id, u.full_name, u.email, u.department, eo.assigned_at
       FROM event_organizers eo
       INNER JOIN users u ON u.id = eo.organizer_id
       WHERE eo.event_id = $1
       ORDER BY eo.assigned_at ASC`,
      [id]
    ),
  ]);

  res.json({
    success: true,
    data: {
      ...event,
      stats: statsRes.rows[0] || { total: 0, active: 0, cancelled: 0, available: event.max_participants, utilization: 0 },
      organizers: organizersRes.rows,
    },
  });
});

// POST /api/events (admin only)
const createEvent = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category_id,
    event_date,
    start_time,
    end_time,
    venue,
    max_participants,
    registration_deadline,
    image_url,
    status = 'draft',
  } = req.body;

  const initialStatus = status === 'published' ? 'published' : 'draft';

  const { rows } = await query(
    `INSERT INTO events (
       title, description, category_id, event_date, start_time, end_time,
       venue, max_participants, registration_deadline,
       image_url, status, created_by
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      title.trim(),
      description.trim(),
      category_id,
      event_date,
      start_time,
      end_time,
      venue.trim(),
      parseInt(max_participants, 10),
      registration_deadline,
      image_url || null,
      initialStatus,
      req.user.id,
    ]
  );

  res.status(201).json({ success: true, data: rows[0] });
});

// PUT /api/events/:id (admin full edit; organizer limited edit per 4.2)
const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existingRes = await query('SELECT * FROM events WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new ApiError(404, 'Event not found');
  }
  const existing = existingRes.rows[0];

  if (req.user.role === 'organizer') {
    const assigned = await isOrganizerAssigned(id, req.user.id);
    if (!assigned) {
      throw new ApiError(403, 'You are not assigned to this event');
    }

    // Organizer can only update description, venue, start_time, end_time, and max_participants (if 0 registrations)
    const { description, venue, start_time, end_time, max_participants } = req.body;

    let nextMax = existing.max_participants;
    if (max_participants !== undefined && Number(max_participants) !== existing.max_participants) {
      const regCountRes = await query(
        "SELECT COUNT(*)::INT AS cnt FROM registrations WHERE event_id = $1 AND registration_status != 'cancelled'",
        [id]
      );
      if (regCountRes.rows[0].cnt > 0) {
        throw new ApiError(400, 'Cannot change max participants after registrations exist');
      }
      nextMax = parseInt(max_participants, 10);
    }

    const nextStart = start_time || existing.start_time;
    const nextEnd = end_time || existing.end_time;
    if (nextEnd <= nextStart) {
      throw new ApiError(400, 'End time must be after start time');
    }

    const { rows } = await query(
      `UPDATE events
       SET description = COALESCE($1, description),
           venue = COALESCE($2, venue),
           start_time = $3,
           end_time = $4,
           max_participants = $5
       WHERE id = $6
       RETURNING *`,
      [description || null, venue || null, nextStart, nextEnd, nextMax, id]
    );

    return res.json({ success: true, data: rows[0] });
  }

  // Admin full edit
  const {
    title,
    description,
    category_id,
    event_date,
    start_time,
    end_time,
    venue,
    max_participants,
    registration_deadline,
    image_url,
  } = req.body;

  const { rows } = await query(
    `UPDATE events
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         category_id = COALESCE($3, category_id),
         event_date = COALESCE($4, event_date),
         start_time = COALESCE($5, start_time),
         end_time = COALESCE($6, end_time),
         venue = COALESCE($7, venue),
         max_participants = COALESCE($8, max_participants),
         registration_deadline = COALESCE($9, registration_deadline),
         image_url = COALESCE($10, image_url)
     WHERE id = $11
     RETURNING *`,
    [
      title || null,
      description || null,
      category_id || null,
      event_date || null,
      start_time || null,
      end_time || null,
      venue || null,
      max_participants ? parseInt(max_participants, 10) : null,
      registration_deadline || null,
      image_url !== undefined ? image_url : null,
      id,
    ]
  );

  res.json({ success: true, data: rows[0] });
});

// DELETE /api/events/:id (admin only; cancel if registrations exist, hard-delete if 0)
const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const regRes = await query('SELECT COUNT(*)::INT AS cnt FROM registrations WHERE event_id = $1', [id]);
  if (regRes.rows[0].cnt > 0) {
    const { rows } = await query(
      "UPDATE events SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [id]
    );
    if (rows.length === 0) {
      throw new ApiError(404, 'Event not found');
    }
    return res.json({
      success: true,
      data: rows[0],
      message: 'Event has existing registrations, so its status was set to Cancelled instead of deleting.',
    });
  }

  const { rows } = await query('DELETE FROM events WHERE id = $1 RETURNING id', [id]);
  if (rows.length === 0) {
    throw new ApiError(404, 'Event not found');
  }

  res.json({ success: true, data: { message: 'Event permanently deleted' } });
});

// Status lifecycle transitions
const transitionStatus = (allowedFrom, targetStatus, allowAssignedOrganizer = false) =>
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const { rows } = await query('SELECT * FROM events WHERE id = $1', [id]);
    if (rows.length === 0) {
      throw new ApiError(404, 'Event not found');
    }
    const event = rows[0];

    if (req.user.role === 'organizer') {
      if (!allowAssignedOrganizer) {
        throw new ApiError(403, 'Only administrators can perform this status transition');
      }
      const assigned = await isOrganizerAssigned(id, req.user.id);
      if (!assigned) {
        throw new ApiError(403, 'You are not assigned to this event');
      }
    }

    if (!allowedFrom.includes(event.status)) {
      throw new ApiError(400, `Cannot change status from "${event.status}" to "${targetStatus}"`);
    }

    if (targetStatus === 'registration_open' && new Date() > new Date(event.registration_deadline)) {
      throw new ApiError(400, 'Cannot open registration after the registration deadline has passed');
    }

    const updated = await query('UPDATE events SET status = $1 WHERE id = $2 RETURNING *', [
      targetStatus,
      id,
    ]);

    res.json({ success: true, data: updated.rows[0] });
  });

const publishEvent = transitionStatus(['draft'], 'published');
const openRegistration = transitionStatus(['published', 'registration_closed'], 'registration_open');
const closeRegistration = transitionStatus(['registration_open'], 'registration_closed');
const startEvent = transitionStatus(['published', 'registration_open', 'registration_closed'], 'ongoing', true);
const completeEvent = transitionStatus(['ongoing'], 'completed', true);
const cancelEvent = transitionStatus(['draft', 'published', 'registration_open', 'registration_closed'], 'cancelled');

// GET /api/events/:id/organizers
const getEventOrganizers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.department, eo.assigned_at
     FROM event_organizers eo
     INNER JOIN users u ON u.id = eo.organizer_id
     WHERE eo.event_id = $1
     ORDER BY eo.assigned_at ASC`,
    [id]
  );
  res.json({ success: true, data: rows });
});

// POST /api/events/:id/organizers
const assignOrganizer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { organizer_id } = req.body;

  const userRes = await query("SELECT id, role FROM users WHERE id = $1 AND role = 'organizer'", [
    organizer_id,
  ]);
  if (userRes.rows.length === 0) {
    throw new ApiError(400, 'Selected user is not a valid organizer');
  }

  const { rows } = await query(
    `INSERT INTO event_organizers (event_id, organizer_id, assigned_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (event_id, organizer_id) DO NOTHING
     RETURNING *`,
    [id, organizer_id, req.user.id]
  );

  res.status(201).json({ success: true, data: rows[0] || { event_id: id, organizer_id } });
});

// DELETE /api/events/:id/organizers/:organizerId
const removeOrganizer = asyncHandler(async (req, res) => {
  const { id, organizerId } = req.params;
  await query('DELETE FROM event_organizers WHERE event_id = $1 AND organizer_id = $2', [
    id,
    organizerId,
  ]);
  res.json({ success: true, data: { message: 'Organizer removed from event' } });
});

module.exports = {
  getEvents,
  getOrganizerEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  publishEvent,
  openRegistration,
  closeRegistration,
  startEvent,
  completeEvent,
  cancelEvent,
  getEventOrganizers,
  assignOrganizer,
  removeOrganizer,
};
