const { body, param, query } = require('express-validator');

const create = [
  body('vendorId').isInt({ min: 1 }).withMessage('vendorId must be a positive integer'),
  body('productName').trim().notEmpty().withMessage('productName is required').isLength({ max: 150 }),
  body('sku').optional().trim().isLength({ max: 64 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').isFloat({ min: 0 }).withMessage('price must be a non-negative number'),
  body('quantityAvailable').optional().isInt({ min: 0 }).withMessage('quantityAvailable must be >= 0'),
  body('reorderLevel').optional().isInt({ min: 0 }),
];

const update = [
  param('productId').isInt({ min: 1 }),
  body('productName').optional().trim().notEmpty().isLength({ max: 150 }),
  body('sku').optional().trim().isLength({ max: 64 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').optional().isFloat({ min: 0 }),
  body('reorderLevel').optional().isInt({ min: 0 }),
  body('isActive').optional().isBoolean(),
];

const idParam = [param('productId').isInt({ min: 1 }).withMessage('productId must be a positive integer')];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim(),
  query('category').optional().trim(),
  query('vendorId').optional().isInt({ min: 1 }),
  query('lowStockOnly').optional().isBoolean(),
];

module.exports = { create, update, idParam, list };
