const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { query } = require('../config/db');

/**
 * Verifies the Bearer JWT and attaches the decoded user payload to req.user.
 * Expected payload shape: { userId, role, vendorId }
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or malformed Authorization header');
  }

  const token = header.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  req.user = {
    userId: decoded.userId,
    role: decoded.role,
    vendorId: decoded.vendorId,
  };
  next();
});

/**
 * Restricts a route to one or more roles.
 * Usage: authorize('admin') or authorize('admin', 'vendor')
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized());
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden('You do not have permission to perform this action'));
  }
  next();
};

/**
 * Authenticates IoT devices via a static API key (x-device-api-key header)
 * rather than JWT, since sensors are not interactive users.
 * Attaches req.device = { deviceId, productId }.
 */
const authenticateDevice = asyncHandler(async (req, res, next) => {
  const apiKey = req.headers['x-device-api-key'];
  if (!apiKey) {
    throw ApiError.unauthorized('Missing x-device-api-key header');
  }

  const result = await query(
    `SELECT device_id, product_id, is_active FROM iot_devices WHERE api_key = $1`,
    [apiKey]
  );

  const device = result.rows[0];
  if (!device || !device.is_active) {
    throw ApiError.unauthorized('Invalid or inactive device API key');
  }

  req.device = { deviceId: device.device_id, productId: device.product_id };
  next();
});

module.exports = { authenticate, authorize, authenticateDevice };
