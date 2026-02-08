const express = require('express');
const router = express.Router();
const requireAdmin = require('../middlewares/requireAdmin');
const {
  getAllTransactions,
  addTransaction,
  getCategories,
  addCategory,
  getAccounts,
  getSettings,
  updateSettings,
  getDebts,
  addDebt,
  addDebtPayment,
  getSummary
} = require('../services/finance');

// Get admin user info
router.get('/me', requireAdmin, (req, res) => {
  res.json({
    email: req.session.user.email,
    name: req.session.user.name,
    picture: req.session.user.picture
  });
});

// Transactions routes
router.post('/transactions', requireAdmin, async (req, res) => {
  try {
    const transactionData = {
      ...req.body,
      created_by: req.session.user.email
    };
    
    const transaction = await addTransaction(transactionData);
    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/transactions', requireAdmin, async (req, res) => {
  try {
    const filters = req.query;
    const transactions = await getAllTransactions(filters);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Categories routes
router.get('/categories', requireAdmin, async (req, res) => {
  try {
    const categories = await getCategories();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/categories', requireAdmin, async (req, res) => {
  try {
    const categoryData = req.body;
    const category = await addCategory(categoryData);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Accounts routes
router.get('/accounts', requireAdmin, async (req, res) => {
  try {
    const accounts = await getAccounts();
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Settings routes
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/settings', requireAdmin, async (req, res) => {
  try {
    const settingsData = req.body;
    const updatedSettings = await updateSettings(settingsData);
    res.json(updatedSettings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Debts routes
router.post('/debts', requireAdmin, async (req, res) => {
  try {
    const debtData = {
      ...req.body,
      created_by: req.session.user.email
    };
    
    const debt = await addDebt(debtData);
    res.status(201).json(debt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/debts/:id/payments', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const paymentData = {
      ...req.body,
      created_by: req.session.user.email
    };
    
    const payment = await addDebtPayment(id, paymentData);
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Summary route
router.get('/summary', requireAdmin, async (req, res) => {
  try {
    const filters = req.query;
    const summary = await getSummary(filters);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;