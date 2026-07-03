const express = require('express');
const vendorController = require('../controllers/vendor.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const vendorValidation = require('../validations/vendor.validation');

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /vendors:
 *   post:
 *     summary: Create a new vendor (admin only)
 *     tags: [Vendors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vendorName, contactDetails]
 *             properties:
 *               vendorName: { type: string, example: Sunrise Electronics }
 *               contactDetails: { type: string, example: "sunrise@example.com" }
 *               address: { type: string, example: "Sirsi, Karnataka, IN" }
 *     responses:
 *       201: { description: Vendor created }
 *   get:
 *     summary: List vendors (paginated, searchable)
 *     tags: [Vendors]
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
 *     responses:
 *       200: { description: Paginated list of vendors }
 */
router
  .route('/')
  .post(authorize('admin'), validate(vendorValidation.create), vendorController.createVendor)
  .get(validate(vendorValidation.list), vendorController.listVendors);

/**
 * @openapi
 * /vendors/{vendorId}:
 *   get:
 *     summary: Get vendor by ID
 *     tags: [Vendors]
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Vendor details }
 *       404: { description: Vendor not found }
 *   put:
 *     summary: Update vendor (admin only)
 *     tags: [Vendors]
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Vendor updated }
 *   delete:
 *     summary: Delete vendor (admin only)
 *     tags: [Vendors]
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Vendor deleted }
 */
router
  .route('/:vendorId')
  .get(validate(vendorValidation.idParam), vendorController.getVendor)
  .put(authorize('admin'), validate(vendorValidation.update), vendorController.updateVendor)
  .delete(authorize('admin'), validate(vendorValidation.idParam), vendorController.deleteVendor);

module.exports = router;
