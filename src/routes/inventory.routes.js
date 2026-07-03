const express = require('express');
const inventoryController = require('../controllers/inventory.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const inventoryValidation = require('../validations/inventory.validation');

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /inventory/{productId}/stock:
 *   post:
 *     summary: Record a stock movement (IN/OUT) for a product
 *     description: >
 *       Atomically updates quantity_available, inserts an inventory_transactions
 *       row, and writes a stock_history snapshot. Rejects OUT transactions that
 *       would drive stock below zero.
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [transactionType, quantity]
 *             properties:
 *               transactionType: { type: string, enum: [IN, OUT], example: OUT }
 *               quantity: { type: integer, example: 5 }
 *               source: { type: string, enum: [MANUAL, PURCHASE, SALE, IOT_SENSOR, ADJUSTMENT], example: SALE }
 *               referenceNote: { type: string, example: "Order #10234" }
 *     responses:
 *       200: { description: Stock updated successfully }
 *       400: { description: Insufficient stock / invalid input }
 */
router.post(
  '/:productId/stock',
  authorize('admin', 'vendor'),
  validate(inventoryValidation.stockUpdate),
  inventoryController.updateStock
);

/**
 * @openapi
 * /inventory/{productId}/transactions:
 *   get:
 *     summary: Get transaction (movement) history for a product
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: List of IN/OUT transactions }
 */
router.get(
  '/:productId/transactions',
  validate(inventoryValidation.productIdParam),
  inventoryController.getTransactionHistory
);

/**
 * @openapi
 * /inventory/{productId}/history:
 *   get:
 *     summary: Get stock-level snapshot history for a product
 *     tags: [Inventory]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: List of previous/updated quantity snapshots }
 */
router.get(
  '/:productId/history',
  validate(inventoryValidation.productIdParam),
  inventoryController.getStockHistory
);

/**
 * @openapi
 * /inventory/transactions:
 *   get:
 *     summary: List all inventory transactions across products (admin)
 *     tags: [Inventory]
 *     parameters:
 *       - in: query
 *         name: transactionType
 *         schema: { type: string, enum: [IN, OUT] }
 *       - in: query
 *         name: source
 *         schema: { type: string, enum: [MANUAL, PURCHASE, SALE, IOT_SENSOR, ADJUSTMENT] }
 *     responses:
 *       200: { description: List of transactions }
 */
router.get('/transactions', authorize('admin'), inventoryController.listAllTransactions);

module.exports = router;
