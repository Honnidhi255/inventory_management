const { query } = require('../config/db');

const UserModel = {
  async create({ email, passwordHash, role, vendorId }) {
    const result = await query(
      `INSERT INTO users (email, password_hash, role, vendor_id)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, email, role, vendor_id, created_at`,
      [email, passwordHash, role, vendorId || null]
    );
    return result.rows[0];
  },

  async findByEmail(email) {
    const result = await query(`SELECT * FROM users WHERE email = $1`, [email]);
    return result.rows[0];
  },

  async findById(userId) {
    const result = await query(
      `SELECT user_id, email, role, vendor_id, is_active, created_at FROM users WHERE user_id = $1`,
      [userId]
    );
    return result.rows[0];
  },
};

module.exports = UserModel;
