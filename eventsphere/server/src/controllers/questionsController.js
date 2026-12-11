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
    const { rows } = await query(
      'SELECT * FROM registration_questions WHERE event_id = $1 ORDER BY sort_order ASC',
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { event_id, question_text, question_type, options = [], is_required = false, sort_order = 0 } = req.body;
    await verifyEventAccess(req.currentUser, event_id);

    const { rows } = await query(
      `INSERT INTO registration_questions (event_id, question_text, question_type, options, is_required, sort_order)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)
       RETURNING *`,
      [event_id, question_text.trim(), question_type, JSON.stringify(options), Boolean(is_required), sort_order]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM registration_questions WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Question not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    const { question_text, question_type, options, is_required, sort_order } = req.body;
    const { rows } = await query(
      `UPDATE registration_questions
       SET question_text = COALESCE($1, question_text),
           question_type = COALESCE($2, question_type),
           options = COALESCE($3::jsonb, options),
           is_required = COALESCE($4, is_required),
           sort_order = COALESCE($5, sort_order)
       WHERE id = $6
       RETURNING *`,
      [question_text ?? null, question_type ?? null, options ? JSON.stringify(options) : null, is_required ?? null, sort_order ?? null, id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT * FROM registration_questions WHERE id = $1', [id]);
    if (!existing.rows.length) throw new ApiError(404, 'Question not found');
    await verifyEventAccess(req.currentUser, existing.rows[0].event_id);

    await query('DELETE FROM registration_questions WHERE id = $1', [id]);
    res.json({ success: true, data: { id } });
  } catch (err) {
    next(err);
  }
};
