const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());

// Stripe webhook route must be before express.json() to receive raw body
// This route needs raw body for signature verification
app.post('/api/payments/webhooks', express.raw({ type: 'application/json' }), (req, res) => {
  const paymentsController = require('./controllers/payments');
  paymentsController.handleStripeWebhook(req, res);
});

// Regular JSON body parsing for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Routes
const routes = require('./routes');
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;
