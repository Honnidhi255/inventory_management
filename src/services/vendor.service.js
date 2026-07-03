const VendorModel = require('../models/vendor.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const VendorService = {
  async createVendor(payload) {
    const vendor = await VendorModel.create(payload);
    logger.info(`Vendor created: ${vendor.vendor_id} (${vendor.vendor_name})`);
    return vendor;
  },

  async listVendors({ page = 1, limit = 20, search = '' }) {
    const offset = (page - 1) * limit;
    const { rows, total } = await VendorModel.findAll({ limit, offset, search });
    return {
      data: rows,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) },
    };
  },

  async getVendor(vendorId) {
    const vendor = await VendorModel.findById(vendorId);
    if (!vendor) throw ApiError.notFound(`Vendor ${vendorId} not found`);
    return vendor;
  },

  async updateVendor(vendorId, fields) {
    await this.getVendor(vendorId); // ensures existence -> 404 if missing
    const mapped = {
      vendor_name: fields.vendorName,
      contact_details: fields.contactDetails,
      address: fields.address,
      is_active: fields.isActive,
    };
    const updated = await VendorModel.update(vendorId, mapped);
    logger.info(`Vendor updated: ${vendorId}`);
    return updated;
  },

  async deleteVendor(vendorId) {
    await this.getVendor(vendorId);
    await VendorModel.remove(vendorId);
    logger.info(`Vendor deleted: ${vendorId}`);
  },
};

module.exports = VendorService;
