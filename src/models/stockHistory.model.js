const { query } = require('../config/db');

const StockHistoryModel = {
  /**
   * Records a stock-level snapshot. Called automatically by the
   * inventory service every time quantity_available changes, inside
   * the same DB transaction as the quantity update itself.
   */
  async create(client, { productId, transactionId, previousQuantity, updatedQuantity }) {
    const result = await client.query(
      `INSERT INTO stock_history (product_id, transaction_id, previous_quantity, updated_quantity)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [productId, transactionId, previousQuantity, updatedQuantity]
    );
    return result.rows[0];
  },

  async findByProduct(productId, { limit = 20, offset = 0 } = {}) {
    const result = await query(
      `SELECT * FROM stock_history
       WHERE product_id = $1
       ORDER BY update_time DESC
       LIMIT $2 OFFSET $3`,
      [productId, limit, offset]
    );
    return result.rows;
  },
};

module.exports = StockHistoryModel;
