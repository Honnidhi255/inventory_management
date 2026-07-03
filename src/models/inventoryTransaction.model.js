const { query } = require('../config/db');

const InventoryTransactionModel = {
  /**
   * Insert a transaction row. Must be run with the transaction client
   * so it commits/rolls back atomically with the product quantity update.
   */
  async create(client, { productId, transactionType, quantityChanged, source, referenceNote, performedBy }) {
    const result = await client.query(
      `INSERT INTO inventory_transactions
         (product_id, transaction_type, quantity_changed, source, reference_note, performed_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [productId, transactionType, quantityChanged, source, referenceNote || null, performedBy || null]
    );
    return result.rows[0];
  },

  async findByProduct(productId, { limit = 20, offset = 0 } = {}) {
    const result = await query(
      `SELECT * FROM inventory_transactions
       WHERE product_id = $1
       ORDER BY transaction_date DESC
       LIMIT $2 OFFSET $3`,
      [productId, limit, offset]
    );
    return result.rows;
  },

  async findAll({ limit = 20, offset = 0, transactionType, source } = {}) {
    const conditions = ['1=1'];
    const values = [];
    let idx = 1;

    if (transactionType) {
      conditions.push(`transaction_type = $${idx}`);
      values.push(transactionType);
      idx += 1;
    }
    if (source) {
      conditions.push(`source = $${idx}`);
      values.push(source);
      idx += 1;
    }

    const result = await query(
      `SELECT it.*, p.product_name
       FROM inventory_transactions it
       JOIN products p ON p.product_id = it.product_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY transaction_date DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    );
    return result.rows;
  },
};

module.exports = InventoryTransactionModel;
