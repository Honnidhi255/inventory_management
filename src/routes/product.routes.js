const express = require('express');
const productController = require('../controllers/product.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const productValidation = require('../validations/product.validation');

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /products:
 *   post:
 *     summary: Create a product (admin or the owning vendor)
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vendorId, productName, price]
 *             properties:
 *               vendorId: { type: integer, example: 1 }
 *               productName: { type: string, example: "Wireless Mouse" }
 *               sku: { type: string, example: "SKU-ELEC-001" }
 *               category: { type: string, example: "Electronics" }
 *               price: { type: number, example: 599.00 }
 *               quantityAvailable: { type: integer, example: 150 }
 *               reorderLevel: { type: integer, example: 20 }
 *     responses:
 *       201: { description: Product created }
 *   get:
 *     summary: List products (paginated, filterable by category/vendor/low-stock)
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: vendorId
 *         schema: { type: integer }
 *       - in: query
 *         name: lowStockOnly
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: Paginated list of products }
 */
router
  .route('/')
  .post(authorize('admin', 'vendor'), validate(productValidation.create), productController.createProduct)
  .get(validate(productValidation.list), productController.listProducts);

/**
 * @openapi
 * /products/{productId}:
 *   get:
 *     summary: Get product by ID
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Product details }
 *   put:
 *     summary: Update product details (not stock quantity)
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Product updated }
 *   delete:
 *     summary: Delete a product
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Product deleted }
 */
router
  .route('/:productId')
  .get(validate(productValidation.idParam), productController.getProduct)
  .put(authorize('admin', 'vendor'), validate(productValidation.update), productController.updateProduct)
  .delete(authorize('admin', 'vendor'), validate(productValidation.idParam), productController.deleteProduct);

/**
 * @openapi
 * /products/{productId}/inventory-status:
 *   get:
 *     summary: Check current inventory status for a product
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Current stock level and low-stock flag }
 */
router.get(
  '/:productId/inventory-status',
  validate(productValidation.idParam),
  productController.getInventoryStatus
);

module.exports = router;
