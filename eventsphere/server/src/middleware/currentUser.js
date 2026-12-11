const { query } = require('../config/db');

/**
 * Loads the current person from the x-user-id header.
 * Note: This is a demo person-selector, NOT authentication.
 */
async function currentUser(req, res, next) {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Select a person from the top-right dropdown',
      });
    }

    const { rows } = await query(
      'SELECT id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active FROM users WHERE id = $1 AND is_active = TRUE',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Select a person from the top-right dropdown',
      });
    }

    req.currentUser = rows[0];
    next();
  } catch (err) {
    if (err.code === '22P02') {
      return res.status(401).json({
        success: false,
        message: 'Select a person from the top-right dropdown',
      });
    }
    next(err);
  }
}

/**
 * Optional currentUser loader for public routes (e.g. /events explore).
 * If x-user-id is provided and valid, attaches req.currentUser; otherwise continues as guest.
 */
async function optionalUser(req, res, next) {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return next();

    const { rows } = await query(
      'SELECT id, name, email, role, department, year_of_study, organization, phone, avatar_url, is_active FROM users WHERE id = $1 AND is_active = TRUE',
      [userId]
    );
    if (rows.length > 0) req.currentUser = rows[0];
    next();
  } catch (_err) {
    next();
  }
}

module.exports = { currentUser, optionalUser };
