const { query } = require('../config/db');
const registrationService = require('../services/registrationService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const ensureAssignedOrAdmin = async (eventId, user) => {
  if (user.role === 'admin') return;
  if (user.role !== 'organizer') {
    throw new ApiError(403, 'You do not have permission to view this event roster');
  }
  const { rows } = await query(
    'SELECT id FROM event_organizers WHERE event_id = $1 AND organizer_id = $2',
    [eventId, user.id]
  );
  if (rows.length === 0) {
    throw new ApiError(403, 'You are not assigned to this event');
  }
};

// POST /api/registrations (student only)
const createRegistration = asyncHandler(async (req, res) => {
  const { event_id } = req.body;
  const registration = await registrationService.registerForEvent(req.user.id, event_id);
  res.status(201).json({ success: true, data: registration });
});

// GET /api/registrations (admin only)
const getAllRegistrations = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;

  const eventId = (req.query.eventId || '').trim();
  const status = (req.query.status || '').trim();
  const search = (req.query.search || '').trim();

  const conditions = [];
  const params = [];

  if (eventId) {
    params.push(eventId);
    conditions.push(`event_id = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`registration_status = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR event_title ILIKE $${params.length})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*)::INT AS total FROM participant_event_details ${whereClause}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT * FROM participant_event_details
     ${whereClause}
     ORDER BY registration_date DESC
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

// GET /api/registrations/my (logged-in user)
const getMyRegistrations = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  const countRes = await query('SELECT COUNT(*)::INT AS total FROM registrations WHERE user_id = $1', [
    req.user.id,
  ]);
  const total = countRes.rows[0].total;

  const { rows } = await query(
    `SELECT
       r.*,
       e.title AS event_title,
       e.event_date,
       e.start_time,
       e.end_time,
       e.venue,
       e.status AS event_status,
       e.registration_fee,
       e.registration_deadline,
       c.category_name
     FROM registrations r
     INNER JOIN events e ON e.id = r.event_id
     INNER JOIN categories c ON c.id = e.category_id
     WHERE r.user_id = $1
     ORDER BY e.event_date ASC, r.registration_date DESC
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

// GET /api/registrations/event/:eventId (admin or assigned organizer)
const getEventRegistrations = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  await ensureAssignedOrAdmin(eventId, req.user);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 200);
  const offset = (page - 1) * limit;
  const search = (req.query.search || '').trim();

  const conditions = ['event_id = $1'];
  const params = [eventId];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR department ILIKE $${params.length})`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countRes = await query(`SELECT COUNT(*)::INT AS total FROM participant_event_details ${whereClause}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT * FROM participant_event_details
     ${whereClause}
     ORDER BY registration_date ASC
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

// PUT /api/registrations/:id/cancel (owner or admin)
const cancelRegistration = asyncHandler(async (req, res) => {
  const updated = await registrationService.cancelRegistration(req.params.id, req.user);
  res.json({ success: true, data: updated });
});

// GET /api/registrations/:id (owner, admin, or assigned organizer)
const getRegistrationById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { rows } = await query(
    `SELECT * FROM participant_event_details WHERE registration_id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Registration not found');
  }

  const reg = rows[0];
  if (req.user.role !== 'admin' && reg.user_id !== req.user.id) {
    await ensureAssignedOrAdmin(reg.event_id, req.user);
  }

  res.json({ success: true, data: reg });
});

module.exports = {
  createRegistration,
  getAllRegistrations,
  getMyRegistrations,
  getEventRegistrations,
  cancelRegistration,
  getRegistrationById,
};
