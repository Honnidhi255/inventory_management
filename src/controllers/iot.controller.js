const IotService = require('../services/iot.service');
const asyncHandler = require('../utils/asyncHandler');

// --- Admin-facing device management -----------------------------------

const registerDevice = asyncHandler(async (req, res) => {
  const device = await IotService.registerDevice(req.body);
  res.status(201).json({
    success: true,
    message: 'IoT device registered. Store the api_key securely — it will not be shown again.',
    data: device,
  });
});

const listDevices = asyncHandler(async (req, res) => {
  const devices = await IotService.listDevices();
  res.status(200).json({ success: true, data: devices });
});

const deactivateDevice = asyncHandler(async (req, res) => {
  await IotService.deactivateDevice(req.params.deviceId);
  res.status(200).json({ success: true, message: 'Device deactivated' });
});

// --- Device-facing ingestion endpoint (authenticated via API key) ------

const ingestStockUpdate = asyncHandler(async (req, res) => {
  const result = await IotService.ingestStockUpdate(req.device, req.body);
  res.status(200).json({ success: true, message: 'Sensor stock update recorded', data: result });
});

module.exports = { registerDevice, listDevices, deactivateDevice, ingestStockUpdate };
