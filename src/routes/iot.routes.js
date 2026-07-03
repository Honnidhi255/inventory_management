const express = require('express');
const iotController = require('../controllers/iot.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorize, authenticateDevice } = require('../middleware/auth.middleware');
const iotValidation = require('../validations/iot.validation');

const router = express.Router();

/**
 * @openapi
 * /iot/devices:
 *   post:
 *     summary: Register a new IoT device against a product (admin only)
 *     description: >
 *       Returns a one-time API key the physical/simulated device uses to
 *       authenticate its automated stock updates via x-device-api-key.
 *     tags: [IoT]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, deviceLabel]
 *             properties:
 *               productId: { type: integer, example: 1 }
 *               deviceLabel: { type: string, example: "Warehouse-A Shelf Sensor 01" }
 *     responses:
 *       201: { description: Device registered, includes api_key }
 *   get:
 *     summary: List registered IoT devices (admin only)
 *     tags: [IoT]
 *     responses:
 *       200: { description: List of devices }
 */
router
  .route('/devices')
  .post(authenticate, authorize('admin'), validate(iotValidation.registerDevice), iotController.registerDevice)
  .get(authenticate, authorize('admin'), iotController.listDevices);

/**
 * @openapi
 * /iot/devices/{deviceId}:
 *   delete:
 *     summary: Deactivate an IoT device (admin only)
 *     tags: [IoT]
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Device deactivated }
 */
router.delete(
  '/devices/:deviceId',
  authenticate,
  authorize('admin'),
  validate(iotValidation.deviceIdParam),
  iotController.deactivateDevice
);

/**
 * @openapi
 * /iot/stock-update:
 *   post:
 *     summary: Sensor-authenticated real-time stock update
 *     description: >
 *       Called directly by IoT devices/sensors (not human users). Authenticated
 *       via the x-device-api-key header instead of a JWT. Internally reuses the
 *       same transactional stock-update logic as manual updates.
 *     tags: [IoT]
 *     security:
 *       - apiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [transactionType, quantity]
 *             properties:
 *               transactionType: { type: string, enum: [IN, OUT], example: OUT }
 *               quantity: { type: integer, example: 2 }
 *     responses:
 *       200: { description: Sensor-driven stock update recorded }
 *       401: { description: Invalid or missing device API key }
 */
router.post(
  '/stock-update',
  authenticateDevice,
  validate(iotValidation.sensorUpdate),
  iotController.ingestStockUpdate
);

module.exports = router;
