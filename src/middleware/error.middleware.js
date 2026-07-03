const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * Catches requests to undefined routes.
 */
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Maps known PostgreSQL error codes to friendly ApiErrors.
 * Reference: https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
function mapPgError(err) {
  switch (err.code) {
    case '23505': // unique_violation
      return ApiError.conflict(`Duplicate value violates a unique constraint: ${err.detail || err.message}`);
    case '23503': // foreign_key_violation
      return ApiError.badRequest(`Invalid reference: ${err.detail || err.message}`);
    case '23514': // check_violation
      return ApiError.badRequest(`Constraint violated: ${err.detail || err.message}`);
    case '22P02': // invalid_text_representation (bad input syntax)
      return ApiError.badRequest('Invalid input format');
    default:
      return null;
  }
}

/**
 * Centralized error handler. Must be registered LAST in the middleware chain.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (err.code && !err.isOperational) {
    const mapped = mapPgError(err);
    if (mapped) error = mapped;
  }

  if (!(error instanceof ApiError)) {
    logger.error(`Unhandled error: ${error.message}`, { stack: error.stack });
    error = ApiError.internal(process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message);
  } else if (error.statusCode >= 500) {
    logger.error(error.message, { stack: error.stack });
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message,
    details: error.details || undefined,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

module.exports = { notFoundHandler, errorHandler };
