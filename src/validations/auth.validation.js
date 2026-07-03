const { body } = require('express-validator');

const register = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long'),
  body('role').optional().isIn(['admin', 'vendor']).withMessage("role must be 'admin' or 'vendor'"),
  body('vendorId').optional().isInt({ min: 1 }),
];

const login = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

module.exports = { register, login };
