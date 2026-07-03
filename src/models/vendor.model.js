const { query } = require('../config/db');

const VendorModel = {
  async create({ vendorName, contactDetails, address }) {
    const result = await query(
      `INSERT INTO vendors (vendor_name, contact_details, address)
       VALUES ($1, $2, $3) RETURNING *`,
      [vendorName, contactDetails, address]
    );
    return result.rows[0];
  },

  async findAll({ limit = 20, offset = 0, search = '' }) {
    const result = await query(
      `SELECT * FROM vendors
       WHERE ($1 = '' OR LOWER(vendor_name) LIKE LOWER('%' || $1 || '%'))
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [search, limit, offset]
    );
    const countResult = await query(
      `SELECT COUNT(*) FROM vendors
       WHERE ($1 = '' OR LOWER(vendor_name) LIKE LOWER('%' || $1 || '%'))`,
      [search]
    );
    return { rows: result.rows, total: Number(countResult.rows[0].count) };
  },

  async findById(vendorId) {
    const result = await query(`SELECT * FROM vendors WHERE vendor_id = $1`, [vendorId]);
    return result.rows[0];
  },

  async update(vendorId, fields) {
    const allowed = ['vendor_name', 'contact_details', 'address', 'is_active'];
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
    if (setClauses.length === 0) return this.findById(vendorId);

    values.push(vendorId);
    const result = await query(
      `UPDATE vendors SET ${setClauses.join(', ')} WHERE vendor_id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  },

  async remove(vendorId) {
    const result = await query(`DELETE FROM vendors WHERE vendor_id = $1 RETURNING vendor_id`, [
      vendorId,
    ]);
    return result.rows[0];
  },
};

module.exports = VendorModel;
