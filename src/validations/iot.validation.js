const { body, param } = require('express-validator');

const registerDevice = [
  body('productId').isInt({ min: 1 }).withMessage('productId must be a positive integer'),
  body('deviceLabel').trim().notEmpty().withMessage('deviceLabel is required').isLength({ max: 100 }),
];

const deviceIdParam = [param('deviceId').isUUID().withMessage('deviceId must be a valid UUID')];

const sensorUpdate = [
  body('transactionType').isIn(['IN', 'OUT']).withMessage("transactionType must be 'IN' or 'OUT'"),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
];

module.exports = { registerDevice, deviceIdParam, sensorUpdate };
