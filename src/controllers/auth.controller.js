const AuthService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await AuthService.register(req.body);
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { userId: user.user_id, email: user.email, role: user.role, vendorId: user.vendor_id, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { token, user } = await AuthService.login(req.body);
  res.status(200).json({ success: true, message: 'Login successful', data: { token, user } });
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await AuthService.getProfile(req.user.userId);
  res.status(200).json({ success: true, data: user });
});

module.exports = { register, login, getProfile };
