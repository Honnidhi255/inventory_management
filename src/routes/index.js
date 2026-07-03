const express = require('express');
const authRoutes = require('./auth.routes');
const vendorRoutes = require('./vendor.routes');
const productRoutes = require('./product.routes');
const inventoryRoutes = require('./inventory.routes');
const iotRoutes = require('./iot.routes');

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Registration, login, and profile
 *   - name: Vendors
 *     description: Vendor CRUD
 *   - name: Products
 *     description: Product CRUD and inventory status
 *   - name: Inventory
 *     description: Stock movements, transactions, and history
 *   - name: IoT
 *     description: IoT device registration and sensor-driven stock updates
 */

router.use('/auth', authRoutes);
router.use('/vendors', vendorRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/iot', iotRoutes);

module.exports = router;
