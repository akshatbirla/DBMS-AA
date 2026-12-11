const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const { JWT_SECRET } = require('../config/jwt');
const { query } = require('../config/db');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication token is missing'));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new ApiError(401, 'Authentication token is missing'));
    }

    if (!JWT_SECRET) {
      return next(new ApiError(500, 'Server JWT configuration is missing'));
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const { rows } = await query(
      'SELECT id, full_name, email, role, is_active FROM users WHERE id = $1',
      [decoded.id]
    );

    if (rows.length === 0) {
      return next(new ApiError(401, 'User account no longer exists'));
    }

    if (!rows[0].is_active) {
      return next(new ApiError(403, 'Your account has been deactivated'));
    }

    req.user = {
      id: rows[0].id,
      full_name: rows[0].full_name,
      email: rows[0].email,
      role: rows[0].role,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session expired. Please login again.'));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token'));
    }
    next(err);
  }
};

module.exports = auth;
