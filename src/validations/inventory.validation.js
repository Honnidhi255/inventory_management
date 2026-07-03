const { body, param } = require('express-validator');

const stockUpdate = [
  param('productId').isInt({ min: 1 }).withMessage('productId must be a positive integer'),
  body('transactionType')
    .isIn(['IN', 'OUT'])
    .withMessage("transactionType must be 'IN' or 'OUT'"),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
  body('source')
    .optional()
    .isIn(['MANUAL', 'PURCHASE', 'SALE', 'IOT_SENSOR', 'ADJUSTMENT']),
  body('referenceNote').optional().trim().isLength({ max: 255 }),
];

const iotStockUpdate = [
  body('transactionType')
    .isIn(['IN', 'OUT'])
    .withMessage("transactionType must be 'IN' or 'OUT'"),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
];

const productIdParam = [
  param('productId').isInt({ min: 1 }).withMessage('productId must be a positive integer'),
];

module.exports = { stockUpdate, iotStockUpdate, productIdParam };
