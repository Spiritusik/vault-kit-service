// Account Controllers
const AccountModel = require('../models/account');

// Get all accounts
const getAllAccounts = async (req, res) => {
  try {
    const accounts = await AccountModel.findAll();
    res.json(accounts);
  } catch (error) {
    console.error('Error in getAllAccounts:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get account by ID
const getAccountById = async (req, res) => {
  try {
    const { id } = req.params;
    const account = await AccountModel.findById(id);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    
    res.json(account);
  } catch (error) {
    console.error('Error in getAccountById:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get account by user_id
const getAccountByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const account = await AccountModel.findByUserId(userId, req.token);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    
    res.json(account);
  } catch (error) {
    console.error('Error in getAccountByUserId:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get current user's account (using authenticated user's ID)
const getCurrentUserAccount = async (req, res) => {
  try {
    // Use the authenticated user's ID from req.user (set by validateToken middleware)
    const userId = req.user.id;
    const account = await AccountModel.findByUserId(userId, req.token);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    
    res.json(account);
  } catch (error) {
    console.error('Error in getCurrentUserAccount:', error);
    res.status(500).json({ error: error.message });
  }
};

// Create a new account
const createAccount = async (req, res) => {
  try {
    const accountData = req.body;
    const account = await AccountModel.create(accountData);
    res.status(201).json(account);
  } catch (error) {
    console.error('Error in createAccount:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update an account
const updateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const accountData = req.body;
    const account = await AccountModel.update(id, accountData);
    res.json(account);
  } catch (error) {
    console.error('Error in updateAccount:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
};

// Delete an account
const deleteAccount = async (req, res) => {
  try {
    const { id } = req.params;
    await AccountModel.delete(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error in deleteAccount:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getAllAccounts,
  getAccountById,
  getAccountByUserId,
  getCurrentUserAccount,
  createAccount,
  updateAccount,
  deleteAccount,
};
