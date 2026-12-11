const { query } = require('../config/db');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        message: 'Select a person from the top-right dropdown',
      });
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied for role "${req.currentUser.role}"`,
      });
    }
    next();
  };
}

/**
 * Verifies the user is either an admin or an organizer assigned to the target event.
 * Expects eventId in req.params.id or req.params.eventId.
 */
async function requireAdminOrAssignedOrganizer(req, res, next) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({ success: false, message: 'Select a person from the top-right dropdown' });
    }
    if (req.currentUser.role === 'admin') return next();
    if (req.currentUser.role !== 'organizer') {
      return res.status(403).json({ success: false, message: 'Only admins or assigned organizers can perform this action' });
    }

    const eventId = req.params.id || req.params.eventId || req.body.event_id;
    if (!eventId) {
      return res.status(400).json({ success: false, message: 'Event ID is required' });
    }

    const { rows } = await query(
      'SELECT 1 FROM event_organizers WHERE event_id = $1 AND user_id = $2',
      [eventId, req.currentUser.id]
    );

    if (rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned to this event',
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireRole, requireAdminOrAssignedOrganizer };
