const { getSheetData, appendToSheet, updateRange } = require('./googleSheets');
const { v4: uuidv4 } = require('uuid');

// Get all transactions with optional filters
const getAllTransactions = async (filters = {}) => {
  try {
    const transactions = await getSheetData('Transactions');
    
    // Apply filters
    let filtered = transactions.filter(t => t.id); // Only valid records
    
    if (filters.month) {
      const [year, month] = filters.month.split('-');
      filtered = filtered.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate.getFullYear() == year && 
               (transactionDate.getMonth() + 1) == month;
      });
    }
    
    if (filters.account) {
      filtered = filtered.filter(t => 
        t.source_account_id === filters.account || 
        t.destination_account_id === filters.account
      );
    }
    
    // Sort by date descending
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return filtered;
  } catch (error) {
    console.error('Error getting transactions:', error);
    throw error;
  }
};

// Add a new transaction
const addTransaction = async (transactionData) => {
  try {
    const id = `TXN-${uuidv4().split('-')[0].toUpperCase()}`;
    
    const rowData = [
      id,
      transactionData.date,
      transactionData.type,
      transactionData.category,
      transactionData.amount,
      transactionData.currency || 'IDR',
      transactionData.source_account_id || '',
      transactionData.destination_account_id || '',
      transactionData.investment_symbol || '',
      transactionData.units || '',
      transactionData.price_per_unit || '',
      transactionData.note || '',
      transactionData.linked_debt_id || '',
      new Date().toISOString(),
      transactionData.created_by || ''
    ];
    
    await appendToSheet('Transactions', rowData);
    
    return { id, ...transactionData };
  } catch (error) {
    console.error('Error adding transaction:', error);
    throw error;
  }
};

// Get all categories grouped by type
const getCategories = async () => {
  try {
    const categories = await getSheetData('Categories');
    
    const result = {
      income: [],
      expense: [],
      investment: []
    };
    
    categories.forEach(cat => {
      if (cat.is_active === 'TRUE' || cat.is_active === true) {
        result[cat.type]?.push({
          id: cat.id,
          category: cat.category,
          description: cat.description
        });
      }
    });
    
    return result;
  } catch (error) {
    console.error('Error getting categories:', error);
    throw error;
  }
};

// Add a new category
const addCategory = async (categoryData) => {
  try {
    const id = `CAT-${uuidv4().split('-')[0].toUpperCase()}`;
    
    const rowData = [
      id,
      categoryData.type,
      categoryData.category,
      categoryData.description || '',
      'TRUE'
    ];
    
    await appendToSheet('Categories', rowData);
    
    return { id, ...categoryData };
  } catch (error) {
    console.error('Error adding category:', error);
    throw error;
  }
};

// Get all accounts
const getAccounts = async () => {
  try {
    const accounts = await getSheetData('Accounts');
    
    return accounts.filter(acc => acc.is_active === 'TRUE' || acc.is_active === true);
  } catch (error) {
    console.error('Error getting accounts:', error);
    throw error;
  }
};

// Get settings
const getSettings = async () => {
  try {
    const settings = await getSheetData('Settings');
    
    const result = {};
    settings.forEach(setting => {
      result[setting.key] = setting.value;
    });
    
    return result;
  } catch (error) {
    console.error('Error getting settings:', error);
    throw error;
  }
};

// Update settings
const updateSettings = async (settingsData) => {
  try {
    const settings = await getSheetData('Settings');
    
    // Prepare updates
    const updates = [];
    const rowIndexes = [];
    
    for (const [key, value] of Object.entries(settingsData)) {
      const settingIndex = settings.findIndex(s => s.key === key);
      
      if (settingIndex !== -1) {
        // Update existing setting
        updates.push([value]);
        rowIndexes.push(settingIndex + 2); // +2 because headers are at row 1, data starts at row 2
      } else {
        // Add new setting
        await appendToSheet('Settings', [key, value]);
      }
    }
    
    // Perform updates if any
    if (updates.length > 0) {
      await updateRange('Settings', 2, 1, updates); // Column B (index 1) contains values
    }
    
    return await getSettings();
  } catch (error) {
    console.error('Error updating settings:', error);
    throw error;
  }
};

// Get all debts
const getDebts = async () => {
  try {
    const debts = await getSheetData('Debts');
    
    return debts.filter(debt => debt.status !== 'paid' && debt.status !== 'cancelled');
  } catch (error) {
    console.error('Error getting debts:', error);
    throw error;
  }
};

// Add a new debt
const addDebt = async (debtData) => {
  try {
    // Check MAX_PIUTANG limit
    const settings = await getSettings();
    const maxPiutang = parseFloat(settings.MAX_PIUTANG) || 0;
    
    if (maxPiutang <= 0) {
      throw new Error('Set limit di Dashboard > Settings');
    }
    
    // Calculate total outstanding piutang
    const allDebts = await getDebts();
    const activePiutang = allDebts
      .filter(d => d.debt_type === 'piutang' && d.status !== 'paid')
      .reduce((sum, debt) => sum + parseFloat(debt.outstanding_amount || debt.principal_amount), 0);
    
    const newPrincipal = parseFloat(debtData.principal_amount);
    if (activePiutang + newPrincipal > maxPiutang) {
      throw new Error('Melebihi limit');
    }
    
    const id = `DEBT-${uuidv4().split('-')[0].toUpperCase()}`;
    
    const rowData = [
      id,
      debtData.debt_type,
      debtData.person_name,
      debtData.principal_amount,
      debtData.currency || 'IDR',
      debtData.start_date,
      debtData.due_date,
      debtData.source_account_id || '',
      'active',
      '0',
      debtData.principal_amount,
      debtData.note || '',
      new Date().toISOString(),
      debtData.created_by || ''
    ];
    
    await appendToSheet('Debts', rowData);
    
    return { id, ...debtData };
  } catch (error) {
    console.error('Error adding debt:', error);
    throw error;
  }
};

// Add a payment to a debt
const addDebtPayment = async (debtId, paymentData) => {
  try {
    // Get the debt to update
    const debts = await getSheetData('Debts');
    const debtIndex = debts.findIndex(d => d.id === debtId);
    
    if (debtIndex === -1) {
      throw new Error('Debt not found');
    }
    
    const debt = debts[debtIndex];
    const currentPaid = parseFloat(debt.total_paid || 0);
    const currentOutstanding = parseFloat(debt.outstanding_amount || debt.principal_amount);
    const newAmount = parseFloat(paymentData.amount);
    
    // Calculate new totals
    const newTotalPaid = currentPaid + newAmount;
    const newOutstanding = Math.max(0, currentOutstanding - newAmount);
    const newStatus = newOutstanding <= 0 ? 'paid' : debt.status;
    
    // Update debt record
    const debtUpdates = [
      [newStatus],
      [newTotalPaid.toString()],
      [newOutstanding.toString()]
    ];
    
    // Update status, total_paid, and outstanding_amount columns (assuming they are columns J, K, L)
    await updateRange('Debts', debtIndex + 2, 8, [[newStatus]]); // Column I (index 8) = status
    await updateRange('Debts', debtIndex + 2, 9, [[newTotalPaid.toString()]]); // Column J (index 9) = total_paid
    await updateRange('Debts', debtIndex + 2, 10, [[newOutstanding.toString()]]); // Column K (index 10) = outstanding_amount
    
    // Add payment record
    const paymentId = `PAY-${uuidv4().split('-')[0].toUpperCase()}`;
    const paymentRow = [
      paymentId,
      debtId,
      paymentData.payment_date,
      paymentData.amount,
      paymentData.from_account_id || '',
      paymentData.to_account_id || '',
      newStatus,
      paymentData.note || '',
      new Date().toISOString(),
      paymentData.created_by || ''
    ];
    
    await appendToSheet('DebtPayments', paymentRow);
    
    return {
      id: paymentId,
      debt_id: debtId,
      ...paymentData,
      status_after_payment: newStatus
    };
  } catch (error) {
    console.error('Error adding debt payment:', error);
    throw error;
  }
};

// Get financial summary
const getSummary = async (filters = {}) => {
  try {
    const transactions = await getAllTransactions(filters);
    const debts = await getDebts();
    
    // Calculate cashflow
    let income = 0;
    let expense = 0;
    let investment = 0;
    
    transactions.forEach(tx => {
      const amount = parseFloat(tx.amount) || 0;
      switch (tx.type) {
        case 'income':
          income += amount;
          break;
        case 'expense':
          expense += amount;
          break;
        case 'investment':
          investment += amount;
          break;
      }
    });
    
    // Calculate portfolio value (simplified)
    const portfolioValue = investment;
    
    // Calculate total debts
    const totalDebts = debts.reduce((sum, debt) => sum + parseFloat(debt.outstanding_amount || debt.principal_amount), 0);
    
    return {
      cashflow: {
        income,
        expense,
        investment,
        net: income - expense - investment
      },
      portfolio: {
        total_value: portfolioValue
      },
      debts: {
        total_outstanding: totalDebts
      }
    };
  } catch (error) {
    console.error('Error getting summary:', error);
    throw error;
  }
};

module.exports = {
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
};