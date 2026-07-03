/**
 * Wraps an async Express route/controller so rejected promises are
 * automatically forwarded to the centralized error middleware via next().
 * @param {Function} fn - async (req, res, next) => {...}
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
