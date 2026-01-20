// Controller functions will be exported from here
// Controllers receive req.token which can be passed to models for RLS-enabled Supabase calls

const accountControllers = require('./accounts');
const productControllers = require('./products');
const paymentControllers = require('./payments');
const subscriptionControllers = require('./subscriptions');
const resourceControllers = require('./resources');

module.exports = {
  ...accountControllers,
  ...productControllers,
  ...paymentControllers,
  ...subscriptionControllers,
  ...resourceControllers,
};
