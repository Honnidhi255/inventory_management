const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/user.model');
const VendorModel = require('../models/vendor.model');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const SALT_ROUNDS = 10;

function issueToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role, vendorId: user.vendor_id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

const AuthService = {
  async register({ email, password, role = 'vendor', vendorId }) {
    const existing = await UserModel.findByEmail(email);
    if (existing) throw ApiError.conflict('A user with this email already exists');

    if (role === 'vendor') {
      if (!vendorId) throw ApiError.badRequest('vendorId is required for vendor-role users');
      const vendor = await VendorModel.findById(vendorId);
      if (!vendor) throw ApiError.badRequest(`Vendor ${vendorId} does not exist`);
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await UserModel.create({ email, passwordHash, role, vendorId });
    logger.info(`User registered: ${user.email} (${user.role})`);

    const token = issueToken(user);
    return { user, token };
  },

  async login({ email, password }) {
    const user = await UserModel.findByEmail(email);
    if (!user || !user.is_active) {
      throw ApiError.unauthorized('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid credentials');
    }

    const token = issueToken(user);
    logger.info(`User logged in: ${user.email}`);
    return {
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        role: user.role,
        vendorId: user.vendor_id,
      },
    };
  },

  async getProfile(userId) {
    const user = await UserModel.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  },
};

module.exports = AuthService;
