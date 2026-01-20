const express = require('express');
const router = express.Router();
const controllers = require('../controllers');
const { validateToken } = require('../middleware/auth');

// Health check route (public - no auth required)
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Protected routes - require authentication
// Example route - replace with your actual routes
router.get('/', validateToken, (req, res) => {
  res.json({ message: 'API is working', user: req.user.email });
});

// Account routes - CRUD operations
router.get('/accounts', validateToken, controllers.getAllAccounts);
router.get('/accounts/me', validateToken, controllers.getCurrentUserAccount); // Get current user's account
router.get('/accounts/user/:userId', validateToken, controllers.getAccountByUserId);
router.get('/accounts/:id', validateToken, controllers.getAccountById);
router.post('/accounts', validateToken, controllers.createAccount);
router.put('/accounts/:id', validateToken, controllers.updateAccount);
router.patch('/accounts/:id', validateToken, controllers.updateAccount);
router.delete('/accounts/:id', validateToken, controllers.deleteAccount);

// Payment routes
router.post('/payments/create-checkout-session', validateToken, controllers.createCheckoutSessionHandler);
router.post('/payments/create-customer-portal-session', validateToken, controllers.createCustomerPortalSessionHandler);

// Product routes - CRUD operations (public, no auth required)
router.get('/products', controllers.getAllProducts);
router.get('/products/:id', controllers.getProductById);
router.post('/products', controllers.createProduct);
router.put('/products/:id', controllers.updateProduct);
router.patch('/products/:id', controllers.updateProduct);
router.delete('/products/:id', controllers.deleteProduct);

// Subscription routes - CRUD operations
router.get('/subscriptions', validateToken, controllers.getAllSubscriptions);
router.get('/subscriptions/:id', validateToken, controllers.getSubscriptionById);
router.post('/subscriptions', validateToken, controllers.createSubscription);
router.put('/subscriptions/:id', validateToken, controllers.updateSubscription);
router.patch('/subscriptions/:id', validateToken, controllers.updateSubscription);
router.delete('/subscriptions/:id', validateToken, controllers.deleteSubscription);

// Resource routes
router.get('/resources/:resourceId/download', validateToken, controllers.downloadResourceTemplate);

// Add your protected routes here
// Example: router.get('/users', validateToken, controllers.getUsers);
// Example: router.get('/prompt/:id', validateToken, controllers.getPrompt);

module.exports = router;
