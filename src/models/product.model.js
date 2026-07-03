const { query } = require('../config/db');

const ProductModel = {
  async create(client, { vendorId, productName, sku, category, price, quantityAvailable, reorderLevel }) {
    const runner = client || { query };
    const result = await runner.query(
      `INSERT INTO products (vendor_id, product_name, sku, category, price, quantity_available, reorder_level)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [vendorId, productName, sku || null, category || null, price, quantityAvailable || 0, reorderLevel || 10]
    );
    return result.rows[0];
  },

  async findAll({ limit = 20, offset = 0, search = '', category, vendorId, lowStockOnly = false }) {
    const conditions = [`($1 = '' OR LOWER(p.product_name) LIKE LOWER('%' || $1 || '%'))`];
    const values = [search];
    let idx = 2;

    if (category) {
      conditions.push(`p.category = $${idx}`);
      values.push(category);
      idx += 1;
    }
    if (vendorId) {
      conditions.push(`p.vendor_id = $${idx}`);
      values.push(vendorId);
      idx += 1;
    }
    if (lowStockOnly) {
      conditions.push(`p.quantity_available <= p.reorder_level`);
    }

    const whereClause = conditions.join(' AND ');

    const result = await query(
      `SELECT p.*, v.vendor_name
       FROM products p
       JOIN vendors v ON v.vendor_id = p.vendor_id
       WHERE ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM products p WHERE ${whereClause}`,
      values
    );

    return { rows: result.rows, total: Number(countResult.rows[0].count) };
  },

  async findById(productId, client) {
    const runner = client || { query };
    const result = await runner.query(
      `SELECT p.*, v.vendor_name
       FROM products p
       JOIN vendors v ON v.vendor_id = p.vendor_id
       WHERE p.product_id = $1`,
      [productId]
    );
    return result.rows[0];
  },

  /**
   * Locks the product row (FOR UPDATE) so concurrent stock changes on the
   * same product are serialized within a transaction. Must be called
   * inside withTransaction() using the transaction's client.
   */
  async findByIdForUpdate(client, productId) {
    const result = await client.query(
      `SELECT * FROM products WHERE product_id = $1 FOR UPDATE`,
      [productId]
    );
    return result.rows[0];
  },

  async update(productId, fields) {
    const allowed = ['product_name', 'sku', 'category', 'price', 'reorder_level', 'is_active'];
    const setClauses = [];
    const values = [];
    let idx = 1;

    for (const [key, value] of Object.entries(fields)) {
      if (allowed.includes(key) && value !== undefined) {
        setClauses.push(`${key} = $${idx}`);
        values.push(value);
        idx += 1;
      }
    }
    if (setClauses.length === 0) return this.findById(productId);

    values.push(productId);
    const result = await query(
      `UPDATE products SET ${setClauses.join(', ')} WHERE product_id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  },

  /**
   * Updates only quantity_available. Intended to run inside a transaction
   * alongside inventory_transactions + stock_history inserts.
   */
  async updateQuantity(client, productId, newQuantity) {
    const result = await client.query(
      `UPDATE products SET quantity_available = $1 WHERE product_id = $2 RETURNING *`,
      [newQuantity, productId]
    );
    return result.rows[0];
  },

  async remove(productId) {
    const result = await query(`DELETE FROM products WHERE product_id = $1 RETURNING product_id`, [
      productId,
    ]);
    return result.rows[0];
  },
};

module.exports = ProductModel;
