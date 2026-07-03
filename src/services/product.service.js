const ProductModel = require('../models/product.model');
const VendorModel = require('../models/vendor.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const ProductService = {
  async createProduct(payload, currentUser) {
    const vendor = await VendorModel.findById(payload.vendorId);
    if (!vendor) throw ApiError.badRequest(`Vendor ${payload.vendorId} does not exist`);

    // A vendor-role user may only create products under their own vendor account
    if (currentUser.role === 'vendor' && currentUser.vendorId !== payload.vendorId) {
      throw ApiError.forbidden('Vendors may only add products under their own vendor account');
    }

    const product = await ProductModel.create(null, payload);
    logger.info(`Product created: ${product.product_id} (${product.product_name})`);
    return product;
  },

  async listProducts(filters) {
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 20;
    const offset = (page - 1) * limit;
    const { rows, total } = await ProductModel.findAll({
      limit,
      offset,
      search: filters.search || '',
      category: filters.category,
      vendorId: filters.vendorId,
      lowStockOnly: filters.lowStockOnly === 'true' || filters.lowStockOnly === true,
    });
    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  },

  async getProduct(productId) {
    const product = await ProductModel.findById(productId);
    if (!product) throw ApiError.notFound(`Product ${productId} not found`);
    return product;
  },

  async updateProduct(productId, fields, currentUser) {
    const existing = await this.getProduct(productId);
    if (currentUser.role === 'vendor' && currentUser.vendorId !== existing.vendor_id) {
      throw ApiError.forbidden('Vendors may only modify their own products');
    }
    const mapped = {
      product_name: fields.productName,
      sku: fields.sku,
      category: fields.category,
      price: fields.price,
      reorder_level: fields.reorderLevel,
      is_active: fields.isActive,
    };
    const updated = await ProductModel.update(productId, mapped);
    logger.info(`Product updated: ${productId}`);
    return updated;
  },

  async deleteProduct(productId, currentUser) {
    const existing = await this.getProduct(productId);
    if (currentUser.role === 'vendor' && currentUser.vendorId !== existing.vendor_id) {
      throw ApiError.forbidden('Vendors may only delete their own products');
    }
    await ProductModel.remove(productId);
    logger.info(`Product deleted: ${productId}`);
  },

  /** Current inventory status for a single product (used by the "check inventory" endpoint). */
  async getInventoryStatus(productId) {
    const product = await this.getProduct(productId);
    return {
      productId: product.product_id,
      productName: product.product_name,
      vendorId: product.vendor_id,
      vendorName: product.vendor_name,
      quantityAvailable: product.quantity_available,
      reorderLevel: product.reorder_level,
      isLowStock: product.quantity_available <= product.reorder_level,
    };
  },
};

module.exports = ProductService;
