// Global variables
let currentUser = null;
let transactions = [];
let categories = { income: [], expense: [], investment: [] };
let accounts = [];
let debts = [];

// DOM Elements
const elements = {
    loginPage: document.getElementById('login-page'),
    dashboardPage: document.getElementById('dashboard-page'),
    loginBtn: document.getElementById('login-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    navLinks: document.querySelectorAll('.nav-link'),
    transactionModal: document.getElementById('transaction-modal'),
    debtModal: document.getElementById('debt-modal'),
    closeButtons: document.querySelectorAll('.close'),
    transactionForm: document.getElementById('transaction-form'),
    debtForm: document.getElementById('debt-form'),
    monthSelect: document.getElementById('month-select'),
    transTypeFilter: document.getElementById('trans-type-filter'),
    transAccountFilter: document.getElementById('trans-account-filter'),
    transMonthFilter: document.getElementById('trans-month-filter'),
    transactionsBody: document.getElementById('transactions-body'),
    debtsBody: document.getElementById('debts-body'),
    addTransactionBtn: document.getElementById('add-transaction-btn'),
    addDebtBtn: document.getElementById('add-debt-btn'),
    saveSettingsBtn: document.getElementById('save-settings-btn'),
    maxPiutangInput: document.getElementById('max-piutang'),
    incomeAmount: document.getElementById('income-amount'),
    expenseAmount: document.getElementById('expense-amount'),
    netAmount: document.getElementById('net-amount'),
    portfolioAmount: document.getElementById('portfolio-amount'),
    totalOutstanding: document.getElementById('total-outstanding'),
    pendingPayments: document.getElementById('pending-payments'),
    recentTransactionsBody: document.getElementById('recent-transactions-body')
};

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
    initializeApp();
    setupEventListeners();
});

// Initialize the app
async function initializeApp() {
    // Check if user is logged in
    const user = await getCurrentUser();
    
    if (user) {
        currentUser = user;
        showDashboard();
        await loadDashboardData();
    } else {
        showLogin();
    }
}

// Set up event listeners
function setupEventListeners() {
    // Navigation
    elements.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            navigateTo(page);
        });
    });

    // Login/Logout
    elements.loginBtn.addEventListener('click', () => {
        window.location.href = '/auth/google';
    });

    elements.logoutBtn.addEventListener('click', logout);

    // Modal controls
    elements.closeButtons.forEach(button => {
        button.addEventListener('click', closeModal);
    });

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal') && e.target.classList.contains('active')) {
            closeModal();
        }
    });

    // Form submissions
    elements.transactionForm.addEventListener('submit', handleTransactionSubmit);
    elements.debtForm.addEventListener('submit', handleDebtSubmit);

    // Buttons
    elements.addTransactionBtn.addEventListener('click', () => {
        resetTransactionForm();
        showModal('transaction');
    });

    elements.addDebtBtn.addEventListener('click', () => {
        resetDebtForm();
        showModal('debt');
    });

    elements.saveSettingsBtn.addEventListener('click', handleSettingsSubmit);

    // Filters
    elements.transTypeFilter.addEventListener('change', loadTransactions);
    elements.transAccountFilter.addEventListener('change', loadTransactions);
    elements.transMonthFilter.addEventListener('change', loadTransactions);
    elements.monthSelect.addEventListener('change', loadDashboardData);
}

// Show login page
function showLogin() {
    elements.loginPage.classList.remove('hidden');
    elements.dashboardPage.classList.add('hidden');
}

// Show dashboard
function showDashboard() {
    elements.loginPage.classList.add('hidden');
    elements.dashboardPage.classList.remove('hidden');
    
    // Highlight dashboard nav link
    elements.navLinks.forEach(link => {
        if (link.getAttribute('data-page') === 'dashboard') {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Navigate to a specific page
function navigateTo(page) {
    // Hide all content sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('hidden');
        section.classList.remove('active');
    });
    
    // Show selected page
    const pageElement = document.getElementById(`${page}-content`);
    if (pageElement) {
        pageElement.classList.remove('hidden');
        pageElement.classList.add('active');
        
        // Update navigation
        elements.navLinks.forEach(link => {
            if (link.getAttribute('data-page') === page) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
        
        // Load page-specific data
        switch (page) {
            case 'dashboard':
                loadDashboardData();
                break;
            case 'transactions':
                loadTransactions();
                populateAccountFilter();
                break;
            case 'debts':
                loadDebts();
                break;
            case 'settings':
                loadSettings();
                break;
        }
    }
}

// Get current user from API
async function getCurrentUser() {
    try {
        const response = await fetch('/api/admin/me');
        if (response.ok) {
            return await response.json();
        }
        return null;
    } catch (error) {
        console.error('Error getting user:', error);
        return null;
    }
}

// Logout function
async function logout() {
    try {
        // Clear session (this will be handled by the backend)
        window.location.href = '/';
    } catch (error) {
        console.error('Error logging out:', error);
    }
}

// Show modal
function showModal(type) {
    if (type === 'transaction') {
        elements.transactionModal.classList.add('active');
    } else if (type === 'debt') {
        elements.debtModal.classList.add('active');
    }
}

// Close modal
function closeModal() {
    elements.transactionModal.classList.remove('active');
    elements.debtModal.classList.remove('active');
}

// Load dashboard data
async function loadDashboardData() {
    try {
        // Generate month options
        generateMonthOptions(elements.monthSelect);
        
        const month = elements.monthSelect.value;
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        
        const response = await fetch(`/api/admin/summary?${params}`);
        if (!response.ok) throw new Error('Failed to load summary');
        
        const summary = await response.json();
        
        // Update stats
        elements.incomeAmount.textContent = formatCurrency(summary.cashflow.income);
        elements.expenseAmount.textContent = formatCurrency(summary.cashflow.expense);
        elements.netAmount.textContent = formatCurrency(summary.cashflow.net);
        elements.portfolioAmount.textContent = formatCurrency(summary.portfolio.total_value);
        
        // Update debts summary
        elements.totalOutstanding.textContent = formatCurrency(summary.debts.total_outstanding);
        // For pending payments, we'll calculate from debts
        const pendingCount = debts.filter(d => d.status !== 'paid').length;
        elements.pendingPayments.textContent = pendingCount;
        
        // Load recent transactions
        await loadRecentTransactions();
        
        // Load charts
        await loadCharts();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        alert('Error loading dashboard data');
    }
}

// Load recent transactions
async function loadRecentTransactions() {
    try {
        const response = await fetch('/api/admin/transactions?limit=5');
        if (!response.ok) throw new Error('Failed to load transactions');
        
        const recentTransactions = await response.json();
        elements.recentTransactionsBody.innerHTML = '';
        
        recentTransactions.slice(0, 5).forEach(tx => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${formatDate(tx.date)}</td>
                <td><span class="status-badge status-${tx.type}">${tx.type}</span></td>
                <td>${tx.category}</td>
                <td>${tx.source_account_id || tx.destination_account_id || 'N/A'}</td>
                <td>${formatCurrency(tx.amount)}</td>
            `;
            elements.recentTransactionsBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading recent transactions:', error);
    }
}

// Load charts
async function loadCharts() {
    try {
        // Load transactions for chart data
        const response = await fetch('/api/admin/transactions');
        if (!response.ok) throw new Error('Failed to load transactions for charts');
        
        const allTransactions = await response.json();
        
        // Prepare data for expense chart
        const expenseByCategory = {};
        allTransactions
            .filter(tx => tx.type === 'expense')
            .forEach(tx => {
                if (!expenseByCategory[tx.category]) {
                    expenseByCategory[tx.category] = 0;
                }
                expenseByCategory[tx.category] += parseFloat(tx.amount) || 0;
            });
        
        // Expense distribution chart
        const expenseCtx = document.getElementById('expense-chart').getContext('2d');
        new Chart(expenseCtx, {
            type: 'pie',
            data: {
                labels: Object.keys(expenseByCategory),
                datasets: [{
                    data: Object.values(expenseByCategory),
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
                        '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
        
        // Cashflow chart (income vs expenses over time)
        const monthlyCashflow = {};
        allTransactions.forEach(tx => {
            const month = new Date(tx.date).toISOString().slice(0, 7); // YYYY-MM
            if (!monthlyCashflow[month]) {
                monthlyCashflow[month] = { income: 0, expense: 0 };
            }
            
            if (tx.type === 'income') {
                monthlyCashflow[month].income += parseFloat(tx.amount) || 0;
            } else if (tx.type === 'expense') {
                monthlyCashflow[month].expense += parseFloat(tx.amount) || 0;
            }
        });
        
        const months = Object.keys(monthlyCashflow).sort();
        const incomeData = months.map(m => monthlyCashflow[m].income);
        const expenseData = months.map(m => monthlyCashflow[m].expense);
        
        const cashflowCtx = document.getElementById('cashflow-chart').getContext('2d');
        new Chart(cashflowCtx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'Income',
                        data: incomeData,
                        borderColor: '#4CAF50',
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        fill: true
                    },
                    {
                        label: 'Expenses',
                        data: expenseData,
                        borderColor: '#F44336',
                        backgroundColor: 'rgba(244, 67, 54, 0.1)',
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error loading charts:', error);
    }
}

// Load transactions
async function loadTransactions() {
    try {
        const type = elements.transTypeFilter.value;
        const account = elements.transAccountFilter.value;
        const month = elements.transMonthFilter.value;
        
        const params = new URLSearchParams();
        if (type) params.append('type', type);
        if (account) params.append('account', account);
        if (month) params.append('month', month);
        
        const response = await fetch(`/api/admin/transactions?${params}`);
        if (!response.ok) throw new Error('Failed to load transactions');
        
        transactions = await response.json();
        renderTransactions();
    } catch (error) {
        console.error('Error loading transactions:', error);
        alert('Error loading transactions');
    }
}

// Render transactions in table
function renderTransactions() {
    elements.transactionsBody.innerHTML = '';
    
    transactions.forEach(tx => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${formatDate(tx.date)}</td>
            <td><span class="status-badge status-${tx.type}">${tx.type}</span></td>
            <td>${tx.category}</td>
            <td>${tx.source_account_id || 'N/A'}</td>
            <td>${tx.destination_account_id || 'N/A'}</td>
            <td>${formatCurrency(tx.amount)}</td>
            <td>${tx.note || ''}</td>
        `;
        elements.transactionsBody.appendChild(row);
    });
}

// Load debts
async function loadDebts() {
    try {
        const response = await fetch('/api/admin/debts');
        if (!response.ok) throw new Error('Failed to load debts');
        
        debts = await response.json();
        renderDebts();
    } catch (error) {
        console.error('Error loading debts:', error);
        alert('Error loading debts');
    }
}

// Render debts in table
function renderDebts() {
    elements.debtsBody.innerHTML = '';
    
    debts.forEach(debt => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${debt.person_name}</td>
            <td>${debt.debt_type}</td>
            <td>${formatCurrency(debt.principal_amount)}</td>
            <td>${formatCurrency(debt.outstanding_amount)}</td>
            <td>${formatDate(debt.due_date)}</td>
            <td><span class="status-badge status-${debt.status}">${debt.status}</span></td>
            <td>
                <button class="btn btn-primary" onclick="makePayment('${debt.id}')">Pay</button>
            </td>
        `;
        elements.debtsBody.appendChild(row);
    });
}

// Make payment for a debt
function makePayment(debtId) {
    // This would open a payment modal in a real implementation
    const amount = prompt('Enter payment amount:');
    if (amount) {
        // In a real app, this would open a payment form
        alert(`Payment of ${formatCurrency(amount)} for debt ${debtId} would be processed`);
    }
}

// Populate account filter dropdown
async function populateAccountFilter() {
    try {
        const response = await fetch('/api/admin/accounts');
        if (!response.ok) throw new Error('Failed to load accounts');
        
        accounts = await response.json();
        
        // Populate transaction account filter
        elements.transAccountFilter.innerHTML = '<option value="">All Accounts</option>';
        accounts.forEach(account => {
            const option = document.createElement('option');
            option.value = account.id;
            option.textContent = account.name;
            elements.transAccountFilter.appendChild(option);
        });
        
        // Populate source/destination account selects in modals
        const sourceAccountSelect = document.getElementById('source-account');
        const destAccountSelect = document.getElementById('dest-account');
        const sourceAccountDebtSelect = document.getElementById('source-account-debt');
        
        // Clear existing options except "None"
        sourceAccountSelect.innerHTML = '<option value="">None</option>';
        destAccountSelect.innerHTML = '<option value="">None</option>';
        sourceAccountDebtSelect.innerHTML = '<option value="">Select Account</option>';
        
        accounts.forEach(account => {
            const sourceOption = document.createElement('option');
            sourceOption.value = account.id;
            sourceOption.textContent = account.name;
            sourceAccountSelect.appendChild(sourceOption);
            
            const destOption = document.createElement('option');
            destOption.value = account.id;
            destOption.textContent = account.name;
            destAccountSelect.appendChild(destOption);
            
            const debtOption = document.createElement('option');
            debtOption.value = account.id;
            debtOption.textContent = account.name;
            sourceAccountDebtSelect.appendChild(debtOption);
        });
    } catch (error) {
        console.error('Error loading accounts:', error);
    }
}

// Populate category dropdown
async function populateCategoryDropdown() {
    try {
        const response = await fetch('/api/admin/categories');
        if (!response.ok) throw new Error('Failed to load categories');
        
        categories = await response.json();
        
        const categorySelect = document.getElementById('trans-category');
        categorySelect.innerHTML = '<option value="">Select Category</option>';
        
        // Add categories based on transaction type
        const transType = document.getElementById('trans-type').value;
        const categoryList = categories[transType] || [];
        
        categoryList.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.category;
            option.textContent = cat.category;
            categorySelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Handle transaction form submission
async function handleTransactionSubmit(e) {
    e.preventDefault();
    
    const formData = {
        date: document.getElementById('trans-date').value,
        type: document.getElementById('trans-type').value,
        category: document.getElementById('trans-category').value,
        newCategory: document.getElementById('new-category').value.trim(),
        amount: document.getElementById('trans-amount').value,
        source_account_id: document.getElementById('source-account').value || null,
        destination_account_id: document.getElementById('dest-account').value || null,
        note: document.getElementById('trans-note').value.trim()
    };
    
    // Use new category if provided
    if (formData.newCategory) {
        formData.category = formData.newCategory;
        
        // Add new category to system
        try {
            await fetch('/api/admin/categories', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: formData.type,
                    category: formData.newCategory
                })
            });
        } catch (error) {
            console.error('Error adding new category:', error);
        }
    }
    
    try {
        const response = await fetch('/api/admin/transactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to add transaction');
        }
        
        alert('Transaction added successfully!');
        closeModal();
        loadTransactions(); // Reload transactions if on transactions page
    } catch (error) {
        console.error('Error adding transaction:', error);
        alert('Error adding transaction: ' + error.message);
    }
}

// Handle debt form submission
async function handleDebtSubmit(e) {
    e.preventDefault();
    
    const formData = {
        debt_type: document.getElementById('debt-type').value,
        person_name: document.getElementById('person-name').value,
        principal_amount: document.getElementById('principal-amount').value,
        due_date: document.getElementById('due-date').value,
        source_account_id: document.getElementById('source-account-debt').value || null,
        note: document.getElementById('debt-note').value.trim()
    };
    
    try {
        const response = await fetch('/api/admin/debts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to add debt');
        }
        
        alert('Debt/Credit added successfully!');
        closeModal();
        loadDebts(); // Reload debts if on debts page
    } catch (error) {
        console.error('Error adding debt:', error);
        alert('Error adding debt: ' + error.message);
    }
}

// Handle settings form submission
async function handleSettingsSubmit() {
    const maxPiutang = elements.maxPiutangInput.value;
    
    if (!maxPiutang) {
        alert('Please enter a value for Max Piutang');
        return;
    }
    
    try {
        const response = await fetch('/api/admin/settings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                MAX_PIUTANG: maxPiutang
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update settings');
        }
        
        alert('Settings updated successfully!');
    } catch (error) {
        console.error('Error updating settings:', error);
        alert('Error updating settings: ' + error.message);
    }
}

// Load settings
async function loadSettings() {
    try {
        const response = await fetch('/api/admin/settings');
        if (!response.ok) throw new Error('Failed to load settings');
        
        const settings = await response.json();
        elements.maxPiutangInput.value = settings.MAX_PIUTANG || '';
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Reset transaction form
function resetTransactionForm() {
    document.getElementById('trans-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('trans-type').value = '';
    document.getElementById('trans-category').innerHTML = '<option value="">Select Category</option>';
    document.getElementById('new-category').value = '';
    document.getElementById('source-account').value = '';
    document.getElementById('dest-account').value = '';
    document.getElementById('trans-amount').value = '';
    document.getElementById('trans-note').value = '';
}

// Reset debt form
function resetDebtForm() {
    document.getElementById('debt-type').value = '';
    document.getElementById('person-name').value = '';
    document.getElementById('principal-amount').value = '';
    document.getElementById('due-date').value = '';
    document.getElementById('source-account-debt').value = '';
    document.getElementById('debt-note').value = '';
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR'
    }).format(amount);
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID');
}

// Generate month options for select element
function generateMonthOptions(selectElement) {
    const today = new Date();
    const options = [];
    
    // Generate options for the past 12 months and the current month
    for (let i = 11; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const value = date.toISOString().substring(0, 7); // YYYY-MM
        const text = date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long' });
        
        const option = document.createElement('option');
        option.value = value;
        option.textContent = text;
        options.push(option);
    }
    
    // Clear existing options except the first one (placeholder)
    while (selectElement.children.length > 1) {
        selectElement.removeChild(selectElement.lastChild);
    }
    
    // Add new options
    options.forEach(option => selectElement.appendChild(option));
}

// Event delegation for dynamically added elements
document.addEventListener('change', (e) => {
    if (e.target.id === 'trans-type') {
        populateCategoryDropdown();
    }
});