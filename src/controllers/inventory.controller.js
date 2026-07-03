const InventoryService = require('../services/inventory.service');
const asyncHandler = require('../utils/asyncHandler');

const updateStock = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { transactionType, quantity, source, referenceNote } = req.body;

  const result = await InventoryService.updateStock({
    productId,
    transactionType,
    quantity,
    source,
    referenceNote,
    performedBy: req.user.userId,
  });

  res.status(200).json({
    success: true,
    message: `Stock ${transactionType === 'IN' ? 'added' : 'removed'} successfully`,
    data: result,
  });
});

const getTransactionHistory = asyncHandler(async (req, res) => {
  const history = await InventoryService.getTransactionHistory(req.params.productId, req.query);
  res.status(200).json({ success: true, data: history });
});

const getStockHistory = asyncHandler(async (req, res) => {
  const history = await InventoryService.getStockHistory(req.params.productId, req.query);
  res.status(200).json({ success: true, data: history });
});

const listAllTransactions = asyncHandler(async (req, res) => {
  const transactions = await InventoryService.listAllTransactions(req.query);
  res.status(200).json({ success: true, data: transactions });
});

module.exports = { updateStock, getTransactionHistory, getStockHistory, listAllTransactions };
