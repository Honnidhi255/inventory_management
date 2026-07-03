const { body, param, query } = require('express-validator');

const create = [
  body('vendorName').trim().notEmpty().withMessage('vendorName is required').isLength({ max: 150 }),
  body('contactDetails').trim().notEmpty().withMessage('contactDetails is required').isLength({ max: 150 }),
  body('address').optional().trim().isString(),
];

const update = [
  param('vendorId').isInt({ min: 1 }).withMessage('vendorId must be a positive integer'),
  body('vendorName').optional().trim().notEmpty().isLength({ max: 150 }),
  body('contactDetails').optional().trim().notEmpty().isLength({ max: 150 }),
  body('address').optional().trim().isString(),
  body('isActive').optional().isBoolean(),
];

const idParam = [param('vendorId').isInt({ min: 1 }).withMessage('vendorId must be a positive integer')];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim(),
];

module.exports = { create, update, idParam, list };
