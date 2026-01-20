// Use STRIPE_TEST_API_KEY from .env, fallback to STRIPE_API_KEY if not set
const stripeApiKey = process.env.STRIPE_TEST_API_KEY || process.env.STRIPE_API_KEY;

if (!stripeApiKey) {
  throw new Error('Missing STRIPE_TEST_API_KEY or STRIPE_API_KEY in environment variables');
}

const stripe = require('stripe')(stripeApiKey);

/**
 * Create a Stripe checkout session
 * @param {Object} params - Checkout session parameters
 * @param {string} params.priceId - Stripe price ID
 * @param {number} params.quantity - Quantity (default: 1)
 * @param {string} params.mode - Checkout mode ('subscription' or 'payment')
 * @param {string} params.successUrl - URL to redirect after successful payment
 * @param {string} params.clientReferenceId - Client reference ID (e.g., account_id)
 * @param {string} [params.customerId] - Stripe customer ID (optional)
 * @returns {Promise<Object>} Stripe checkout session object
 */
async function createCheckoutSession({
  priceId,
  quantity = 1,
  mode = 'subscription',
  successUrl,
  clientReferenceId,
  customerId = null,
}) {
  try {
    console.log('Creating Stripe checkout session with params:', {
      priceId,
      quantity,
      mode,
      successUrl,
      clientReferenceId,
      customerId: customerId || 'null',
    });

    const sessionParams = {
      line_items: [
        {
          price: priceId,
          quantity: quantity,
        },
      ],
      mode: mode,
      success_url: successUrl,
      client_reference_id: clientReferenceId,
      subscription_data: {
        metadata: {
          account_id: clientReferenceId, // Pass account_id in subscription metadata
        },
      },
    };

    // Only add customer if it exists
    if (customerId) {
      sessionParams.customer = customerId;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    console.log('Stripe checkout session created successfully:', session.id);
    return session;
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error);
    throw new Error(`Failed to create checkout session: ${error.message}`);
  }
}

module.exports = {
  createCheckoutSession,
};
