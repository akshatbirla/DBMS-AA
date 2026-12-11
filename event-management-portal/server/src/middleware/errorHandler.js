const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // PostgreSQL error mappings
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Duplicate record already exists';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced record does not exist or is in use';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input violates database constraints';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid ID or parameter format';
  } else if (err.code === 'ECONNREFUSED' || err.message?.includes('connect ECONNREFUSED')) {
    statusCode = 500;
    message = 'Database connection unavailable. Check DATABASE_URL in server/.env';
  }

  if (statusCode >= 500) {
    console.error('[Error]', err);
  }

  const response = {
    success: false,
    message,
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
