// Database models will be exported from here
// Models should accept a userToken parameter and use createUserClient for RLS

const AccountModel = require('./account');
const ProductModel = require('./product');
const SubscriptionModel = require('./subscription');

module.exports = {
  AccountModel,
  ProductModel,
  SubscriptionModel,
};
