// Use STRIPE_TEST_API_KEY from .env, fallback to STRIPE_API_KEY if not set
const stripeApiKey = process.env.STRIPE_TEST_API_KEY || process.env.STRIPE_API_KEY;

if (!stripeApiKey) {
  throw new Error('Missing STRIPE_TEST_API_KEY or STRIPE_API_KEY in environment variables');
}

const stripe = require('stripe')(stripeApiKey);

/**
 * Create a Stripe customer portal session
 * @param {Object} params - Customer portal session parameters
 * @param {string} params.customer - Stripe customer ID
 * @param {string} params.returnUrl - URL to redirect after customer portal session ends
 * @returns {Promise<Object>} Stripe customer portal session object
 */
async function createCustomerPortalSession({
  customer,
  returnUrl,
}) {
  try {
    console.log('Creating Stripe customer portal session with params:', {
      customer,
      returnUrl,
    });

    const sessionParams = {
      customer: customer,
      return_url: returnUrl,
    };

    const session = await stripe.billingPortal.sessions.create(sessionParams);

    console.log('Stripe customer portal session created successfully:', session.id);
    return session;
  } catch (error) {
    console.error('Error creating Stripe customer portal session:', error);
    throw new Error(`Failed to create customer portal session: ${error.message}`);
  }
}

module.exports = {
  createCustomerPortalSession,
};
