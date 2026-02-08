const express = require('express');
const router = express.Router();
const { addTransaction } = require('../services/finance');

// Webhook for n8n integration
router.post('/transactions', async (req, res) => {
  const apiKey = req.query.api_key;
  const validApiKeys = process.env.WEBHOOK_API_KEYS ? process.env.WEBHOOK_API_KEYS.split(',') : [];
  
  if (!apiKey || !validApiKeys.includes(apiKey)) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  
  try {
    const transactionData = {
      ...req.body,
      created_by: 'webhook'
    };
    
    const transaction = await addTransaction(transactionData);
    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;