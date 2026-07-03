const crypto = require('crypto');
const { query } = require('../config/db');

const IotDeviceModel = {
  async register({ productId, deviceLabel }) {
    const apiKey = crypto.randomBytes(24).toString('hex');
    const result = await query(
      `INSERT INTO iot_devices (product_id, device_label, api_key)
       VALUES ($1, $2, $3) RETURNING device_id, product_id, device_label, api_key, created_at`,
      [productId, deviceLabel, apiKey]
    );
    return result.rows[0];
  },

  async findAll() {
    const result = await query(
      `SELECT device_id, product_id, device_label, is_active, last_seen_at, created_at
       FROM iot_devices ORDER BY created_at DESC`
    );
    return result.rows;
  },

  async touchLastSeen(deviceId) {
    await query(`UPDATE iot_devices SET last_seen_at = NOW() WHERE device_id = $1`, [deviceId]);
  },

  async deactivate(deviceId) {
    const result = await query(
      `UPDATE iot_devices SET is_active = FALSE WHERE device_id = $1 RETURNING device_id`,
      [deviceId]
    );
    return result.rows[0];
  },
};

module.exports = IotDeviceModel;
