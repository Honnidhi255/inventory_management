const IotDeviceModel = require('../models/iotDevice.model');
const ProductModel = require('../models/product.model');
const InventoryService = require('./inventory.service');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * Service layer for IoT-based inventory tracking. Kept separate from the
 * core inventory service so it can evolve independently (e.g. batching,
 * message-queue ingestion, MQTT bridge) without touching manual-update
 * code paths. Internally it reuses InventoryService.updateStock so every
 * sensor-driven change still goes through the same transactional,
 * negative-stock-safe logic and produces the same audit trail.
 */
const IotService = {
  async registerDevice({ productId, deviceLabel }) {
    const product = await ProductModel.findById(productId);
    if (!product) throw ApiError.badRequest(`Product ${productId} does not exist`);

    const device = await IotDeviceModel.register({ productId, deviceLabel });
    logger.info(`IoT device registered: ${device.device_id} for product ${productId}`);
    return device;
  },

  async listDevices() {
    return IotDeviceModel.findAll();
  },

  /**
   * Ingests a real-time stock update reported by a sensor. Example use
   * case: a weight-sensor shelf or barcode scanner at a warehouse bin
   * reports a change without any human interaction.
   */
  async ingestStockUpdate(device, { transactionType, quantity }) {
    const result = await InventoryService.updateStock({
      productId: device.productId,
      transactionType,
      quantity,
      source: 'IOT_SENSOR',
      referenceNote: `Automated update from device ${device.deviceId}`,
    });

    await IotDeviceModel.touchLastSeen(device.deviceId);
    return result;
  },

  async deactivateDevice(deviceId) {
    const device = await IotDeviceModel.deactivate(deviceId);
    if (!device) throw ApiError.notFound('Device not found');
    return device;
  },
};

module.exports = IotService;
