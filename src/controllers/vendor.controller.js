const VendorService = require('../services/vendor.service');
const asyncHandler = require('../utils/asyncHandler');

const createVendor = asyncHandler(async (req, res) => {
  const vendor = await VendorService.createVendor(req.body);
  res.status(201).json({ success: true, message: 'Vendor created successfully', data: vendor });
});

const listVendors = asyncHandler(async (req, res) => {
  const result = await VendorService.listVendors(req.query);
  res.status(200).json({ success: true, ...result });
});

const getVendor = asyncHandler(async (req, res) => {
  const vendor = await VendorService.getVendor(req.params.vendorId);
  res.status(200).json({ success: true, data: vendor });
});

const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await VendorService.updateVendor(req.params.vendorId, req.body);
  res.status(200).json({ success: true, message: 'Vendor updated successfully', data: vendor });
});

const deleteVendor = asyncHandler(async (req, res) => {
  await VendorService.deleteVendor(req.params.vendorId);
  res.status(200).json({ success: true, message: 'Vendor deleted successfully' });
});

module.exports = { createVendor, listVendors, getVendor, updateVendor, deleteVendor };
