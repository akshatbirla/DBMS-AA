const { pool, query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const ensureAssignedOrAdmin = async (eventId, user) => {
  if (user.role === 'admin') return;
  if (user.role !== 'organizer') {
    throw new ApiError(403, 'You do not have permission to manage attendance for this event');
  }
  const { rows } = await query(
    'SELECT id FROM event_organizers WHERE event_id = $1 AND organizer_id = $2',
    [eventId, user.id]
  );
  if (rows.length === 0) {
    throw new ApiError(403, 'You are not assigned to this event');
  }
};

// GET /api/attendance/event/:eventId (admin or assigned organizer)
const getEventAttendance = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  await ensureAssignedOrAdmin(eventId, req.user);

  const { rows } = await query(
    `SELECT
       ped.registration_id,
       ped.user_id,
       ped.event_id,
       ped.full_name,
       ped.email,
       ped.phone,
       ped.department,
       ped.academic_year,
       ped.registration_status,
       a.id AS attendance_id,
       a.attendance_status,
       a.marked_at
     FROM participant_event_details ped
     LEFT JOIN attendance a ON a.registration_id = ped.registration_id
     WHERE ped.event_id = $1 AND ped.registration_status != 'cancelled'
     ORDER BY ped.full_name ASC`,
    [eventId]
  );

  const total = rows.length;
  const present = rows.filter((r) => r.attendance_status === 'present').length;
  const absent = rows.filter((r) => r.attendance_status === 'absent').length;
  const percentage = total > 0 ? Number(((present * 100) / total).toFixed(2)) : 0;

  res.json({
    success: true,
    data: {
      participants: rows,
      summary: { total, present, absent, unmarked: total - present - absent, percentage },
    },
  });
});

// POST /api/attendance (admin or assigned organizer; supports single or bulk upsert)
const markAttendance = asyncHandler(async (req, res) => {
  const records = Array.isArray(req.body.records)
    ? req.body.records
    : [{ registration_id: req.body.registration_id, attendance_status: req.body.attendance_status }];

  if (records.length === 0) {
    throw new ApiError(400, 'No attendance records provided');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const results = [];

    for (const rec of records) {
      if (!rec.registration_id || !['present', 'absent'].includes(rec.attendance_status)) {
        throw new ApiError(400, 'Each record requires a valid registration_id and attendance_status (present/absent)');
      }

      const regRes = await client.query(
        'SELECT id, event_id, registration_status FROM registrations WHERE id = $1',
        [rec.registration_id]
      );
      if (regRes.rows.length === 0) {
        throw new ApiError(404, `Registration ${rec.registration_id} not found`);
      }

      const reg = regRes.rows[0];
      if (reg.registration_status === 'cancelled') {
        throw new ApiError(400, 'Cannot mark attendance for a cancelled registration');
      }

      if (req.user.role === 'organizer') {
        const assignRes = await client.query(
          'SELECT id FROM event_organizers WHERE event_id = $1 AND organizer_id = $2',
          [reg.event_id, req.user.id]
        );
        if (assignRes.rows.length === 0) {
          throw new ApiError(403, 'You are not assigned to this event');
        }
      }

      // Upsert on UNIQUE(registration_id) to prevent duplicates
      const attRes = await client.query(
        `INSERT INTO attendance (registration_id, attendance_status, marked_by, marked_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (registration_id) DO UPDATE
         SET attendance_status = EXCLUDED.attendance_status,
             marked_by = EXCLUDED.marked_by,
             marked_at = NOW()
         RETURNING *`,
        [rec.registration_id, rec.attendance_status, req.user.id]
      );

      const nextRegStatus = rec.attendance_status === 'present' ? 'attended' : 'absent';
      await client.query(
        'UPDATE registrations SET registration_status = $1 WHERE id = $2',
        [nextRegStatus, rec.registration_id]
      );

      results.push(attRes.rows[0]);
    }

    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      data: results.length === 1 ? results[0] : results,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// PUT /api/attendance/:id (admin or assigned organizer)
const updateAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { attendance_status } = req.body;

  if (!['present', 'absent'].includes(attendance_status)) {
    throw new ApiError(400, 'attendance_status must be present or absent');
  }

  const existingRes = await query(
    `SELECT a.*, r.event_id
     FROM attendance a
     INNER JOIN registrations r ON r.id = a.registration_id
     WHERE a.id = $1`,
    [id]
  );

  if (existingRes.rows.length === 0) {
    throw new ApiError(404, 'Attendance record not found');
  }

  await ensureAssignedOrAdmin(existingRes.rows[0].event_id, req.user);

  const { rows } = await query(
    `UPDATE attendance
     SET attendance_status = $1, marked_by = $2, marked_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [attendance_status, req.user.id, id]
  );

  const nextRegStatus = attendance_status === 'present' ? 'attended' : 'absent';
  await query('UPDATE registrations SET registration_status = $1 WHERE id = $2', [
    nextRegStatus,
    existingRes.rows[0].registration_id,
  ]);

  res.json({ success: true, data: rows[0] });
});

module.exports = {
  getEventAttendance,
  markAttendance,
  updateAttendance,
};
