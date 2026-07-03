const ProductService = require('../services/product.service');
const asyncHandler = require('../utils/asyncHandler');

const createProduct = asyncHandler(async (req, res) => {
  const product = await ProductService.createProduct(req.body, req.user);
  res.status(201).json({ success: true, message: 'Product created successfully', data: product });
});

const listProducts = asyncHandler(async (req, res) => {
  const result = await ProductService.listProducts(req.query);
  res.status(200).json({ success: true, ...result });
});

const getProduct = asyncHandler(async (req, res) => {
  const product = await ProductService.getProduct(req.params.productId);
  res.status(200).json({ success: true, data: product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await ProductService.updateProduct(req.params.productId, req.body, req.user);
  res.status(200).json({ success: true, message: 'Product updated successfully', data: product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  await ProductService.deleteProduct(req.params.productId, req.user);
  res.status(200).json({ success: true, message: 'Product deleted successfully' });
});

const getInventoryStatus = asyncHandler(async (req, res) => {
  const status = await ProductService.getInventoryStatus(req.params.productId);
  res.status(200).json({ success: true, data: status });
});

module.exports = {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  getInventoryStatus,
};
