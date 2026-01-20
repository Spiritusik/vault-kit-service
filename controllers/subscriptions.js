// Subscription Controllers
const SubscriptionModel = require('../models/subscription');

// Get all subscriptions
const getAllSubscriptions = async (req, res) => {
  try {
    const userToken = req.token; // Get token from validateToken middleware
    const subscriptions = await SubscriptionModel.findAll(userToken);
    res.json(subscriptions);
  } catch (error) {
    console.error('Error in getAllSubscriptions:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get subscription by ID
const getSubscriptionById = async (req, res) => {
  try {
    const { id } = req.params;
    const userToken = req.token; // Get token from validateToken middleware
    const subscription = await SubscriptionModel.findById(id, userToken);
    
    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    res.json(subscription);
  } catch (error) {
    console.error('Error in getSubscriptionById:', error);
    res.status(500).json({ error: error.message });
  }
};

// Create a new subscription
const createSubscription = async (req, res) => {
  try {
    const subscriptionData = req.body;
    const userToken = req.token; // Get token from validateToken middleware
    const subscription = await SubscriptionModel.create(subscriptionData, userToken);
    res.status(201).json(subscription);
  } catch (error) {
    console.error('Error in createSubscription:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update a subscription
const updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const subscriptionData = req.body;
    const userToken = req.token; // Get token from validateToken middleware
    const subscription = await SubscriptionModel.update(id, subscriptionData, userToken);
    res.json(subscription);
  } catch (error) {
    console.error('Error in updateSubscription:', error);
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
};

// Delete a subscription
const deleteSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const userToken = req.token; // Get token from validateToken middleware
    await SubscriptionModel.delete(id, userToken);
    res.status(204).send();
  } catch (error) {
    console.error('Error in deleteSubscription:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getAllSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  deleteSubscription,
};
