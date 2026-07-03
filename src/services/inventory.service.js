const { withTransaction } = require('../config/db');
const ProductModel = require('../models/product.model');
const InventoryTransactionModel = require('../models/inventoryTransaction.model');
const StockHistoryModel = require('../models/stockHistory.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const InventoryService = {
  /**
   * Core stock-update routine used by every code path that changes
   * quantity_available (manual updates, purchases, sales, IoT sensors).
   *
   * Consistency guarantees:
   *  - The product row is locked with SELECT ... FOR UPDATE inside a
   *    transaction, so concurrent updates on the same product are
   *    serialized (no lost updates / race conditions).
   *  - quantity_available, inventory_transactions, and stock_history
   *    are all written atomically: if any step fails, the whole
   *    operation rolls back.
   *  - OUT transactions are rejected before commit if they would drive
   *    quantity_available below zero (negative inventory prevention);
   *    the DB CHECK constraint is a second line of defense.
   *
   * @param {Object} params
   * @param {number} params.productId
   * @param {'IN'|'OUT'} params.transactionType
   * @param {number} params.quantity - positive integer
   * @param {'MANUAL'|'PURCHASE'|'SALE'|'IOT_SENSOR'|'ADJUSTMENT'} [params.source]
   * @param {string} [params.referenceNote]
   * @param {number} [params.performedBy] - user_id of the actor, if any
   */
  async updateStock({ productId, transactionType, quantity, source = 'MANUAL', referenceNote, performedBy }) {
    if (!['IN', 'OUT'].includes(transactionType)) {
      throw ApiError.badRequest("transactionType must be 'IN' or 'OUT'");
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw ApiError.badRequest('quantity must be a positive integer');
    }

    const result = await withTransaction(async (client) => {
      const product = await ProductModel.findByIdForUpdate(client, productId);
      if (!product) {
        throw ApiError.notFound(`Product ${productId} not found`);
      }

      const previousQuantity = product.quantity_available;
      const delta = transactionType === 'IN' ? quantity : -quantity;
      const updatedQuantity = previousQuantity + delta;

      if (updatedQuantity < 0) {
        throw ApiError.badRequest(
          `Insufficient stock for product ${productId}: available ${previousQuantity}, requested OUT ${quantity}`
        );
      }

      const updatedProduct = await ProductModel.updateQuantity(client, productId, updatedQuantity);

      const transaction = await InventoryTransactionModel.create(client, {
        productId,
        transactionType,
        quantityChanged: quantity,
        source,
        referenceNote,
        performedBy,
      });

      const historyEntry = await StockHistoryModel.create(client, {
        productId,
        transactionId: transaction.transaction_id,
        previousQuantity,
        updatedQuantity,
      });

      return { product: updatedProduct, transaction, historyEntry };
    });

    logger.inventoryEvent({
      productId,
      transactionType,
      quantity,
      source,
      previousQuantity: result.historyEntry.previous_quantity,
      updatedQuantity: result.historyEntry.updated_quantity,
      performedBy: performedBy || null,
    });

    return result;
  },

  async getTransactionHistory(productId, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    return InventoryTransactionModel.findByProduct(productId, { limit, offset });
  },

  async getStockHistory(productId, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    return StockHistoryModel.findByProduct(productId, { limit, offset });
  },

  async listAllTransactions(filters) {
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 20;
    const offset = (page - 1) * limit;
    return InventoryTransactionModel.findAll({
      limit,
      offset,
      transactionType: filters.transactionType,
      source: filters.source,
    });
  },
};

module.exports = InventoryService;
