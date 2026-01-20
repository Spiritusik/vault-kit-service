// Payments Controllers
// Use STRIPE_TEST_API_KEY for webhook verification (same key as checkout sessions)
const stripeApiKey = process.env.STRIPE_TEST_API_KEY || process.env.STRIPE_API_KEY;
const stripe = require('stripe')(stripeApiKey);
const { createCheckoutSession } = require('../lib/stripe_checkout_sessions');
const { createCustomerPortalSession } = require('../lib/stripe_customer_portal_sessions');
const AccountModel = require('../models/account');
const SubscriptionModel = require('../models/subscription');
const ProductModel = require('../models/product');

// Helper function to safely convert Unix timestamp to ISO string
function timestampToISO(timestamp) {
  if (!timestamp || timestamp === null || timestamp === undefined) {
    return null;
  }
  try {
    const date = new Date(timestamp * 1000);
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid timestamp:', timestamp);
      return null;
    }
    return date.toISOString();
  } catch (err) {
    console.error('Error converting timestamp to ISO:', err);
    return null;
  }
}

// Helper function to extract subscription data from Stripe subscription object
function extractSubscriptionData(stripeSubscription) {
  const data = {
    product_id: null,
    amount: null,
    currency: null,
    billing_cycle: null,
  };

  try {
    // Get the first subscription item (most subscriptions have one item)
    if (stripeSubscription.items && stripeSubscription.items.data && stripeSubscription.items.data.length > 0) {
      const item = stripeSubscription.items.data[0];
      const price = item.price;

      // Extract product ID
      if (price && price.product) {
        data.product_id = typeof price.product === 'string' ? price.product : price.product.id;
      }

      // Extract amount (convert from cents to dollars/currency unit)
      if (price && price.unit_amount !== undefined) {
        data.amount = (price.unit_amount / 100).toString(); // Convert cents to currency unit
      }

      // Extract currency
      if (price && price.currency) {
        data.currency = price.currency.toUpperCase();
      }

      // Extract billing cycle (monthly or yearly)
      if (price && price.recurring && price.recurring.interval) {
        const interval = price.recurring.interval.toLowerCase();
        data.billing_cycle = interval === 'month' ? 'monthly' : interval === 'year' ? 'yearly' : interval;
      }
    }
  } catch (err) {
    console.error('Error extracting subscription data from Stripe:', err);
  }

  return data;
}

// Stripe webhook handler
const handleStripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.WEBHOOK_SIGNING_SECRET;

  let event;

  try {
    // Verify the webhook signature
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        console.log('PaymentIntent was successful!', paymentIntent.id);
        // Add your payment success logic here
        break;
      
      case 'payment_method.attached':
        const paymentMethod = event.data.object;
        console.log('PaymentMethod was attached to a Customer!', paymentMethod.id);
        // Add your payment method logic here
        break;
      
      case 'checkout.session.completed':
        const session = event.data.object;
        console.log('Checkout session completed!', session.id);
        
        // If this is a subscription checkout, we can link the customer to the account
        if (session.mode === 'subscription' && session.client_reference_id && session.customer) {
          try {
            const accountId = session.client_reference_id;
            // Use admin client for webhook operations
            const account = await AccountModel.findById(accountId, true);
            
            if (account) {
              // Update account with stripe_customer_id if not already set
              if (!account.stripe_customer_id) {
                const updatedAccount = await AccountModel.update(accountId, {
                  stripe_customer_id: session.customer,
                }, true); // Use admin client
                if (updatedAccount) {
                  console.log('Updated account with stripe_customer_id:', accountId, session.customer);
                } else {
                  console.error('Failed to update account - account not found:', accountId);
                }
              } else if (account.stripe_customer_id !== session.customer) {
                // Update if different (shouldn't happen, but just in case)
                const updatedAccount = await AccountModel.update(accountId, {
                  stripe_customer_id: session.customer,
                }, true); // Use admin client
                if (updatedAccount) {
                  console.log('Updated account stripe_customer_id (changed):', accountId);
                } else {
                  console.error('Failed to update account - account not found:', accountId);
                }
              }
            } else {
              console.error('Account not found for client_reference_id:', session.client_reference_id);
            }
          } catch (err) {
            console.error('Error updating account with customer ID:', err);
          }
        }
        break;
      
      case 'customer.subscription.created':
        const subscription = event.data.object;
        console.log('Subscription created!', subscription.id);
        
        try {
          // Get account_id from subscription metadata (set during checkout session creation)
          let accountId = null;
          
          if (subscription.metadata && subscription.metadata.account_id) {
            accountId = subscription.metadata.account_id;
            console.log('Found account_id from subscription metadata:', accountId);
          }
          
          // Fallback: Try to find account by stripe_customer_id
          if (!accountId && subscription.customer) {
            const account = await AccountModel.findByStripeCustomerId(subscription.customer);
            if (account) {
              accountId = account.id;
              console.log('Found account_id from stripe_customer_id:', accountId);
            }
          }
          
          // Last resort: Try to retrieve checkout session to get client_reference_id
          if (!accountId && subscription.customer) {
            try {
              // Retrieve the checkout session from Stripe to get client_reference_id
              const checkoutSessions = await stripe.checkout.sessions.list({
                customer: subscription.customer,
                limit: 1,
              });
              
              if (checkoutSessions.data && checkoutSessions.data.length > 0) {
                const session = checkoutSessions.data[0];
                if (session.client_reference_id) {
                  accountId = session.client_reference_id;
                  console.log('Found account_id from checkout session client_reference_id:', accountId);
                }
              }
            } catch (err) {
              console.log('Could not retrieve checkout session:', err.message);
            }
          }
          
          if (!accountId) {
            console.error('Could not find account_id for subscription:', subscription.id);
            console.log('Skipping subscription creation - will retry on next webhook event');
            return;
          }
          
          // Extract subscription data from Stripe
          const subscriptionDataFromStripe = extractSubscriptionData(subscription);
          
          // Get product name from products table if product_id exists
          let productName = null;
          if (subscriptionDataFromStripe.product_id) {
            try {
              const product = await ProductModel.findById(subscriptionDataFromStripe.product_id, true); // Use admin client
              if (product && product.name) {
                productName = product.name;
                console.log('Found product name:', productName);
              }
            } catch (err) {
              console.error('Error fetching product:', err);
            }
          }
          
          // Update account with product name (plan) and subscription status
          if (productName) {
            try {
              await AccountModel.update(accountId, {
                plan: productName,
                subscription_status: subscription.status, // active, trialing, etc.
              }, true); // Use admin client
              console.log('Updated account with plan and subscription_status:', {
                plan: productName,
                subscription_status: subscription.status,
              });
            } catch (err) {
              console.error('Error updating account with plan:', err);
            }
          } else {
            // Even if no product name, update subscription status
            try {
              await AccountModel.update(accountId, {
                subscription_status: subscription.status,
              }, true); // Use admin client
              console.log('Updated account subscription_status:', subscription.status);
            } catch (err) {
              console.error('Error updating account subscription_status:', err);
            }
          }
          
          // Ensure account has stripe_customer_id set
          if (subscription.customer) {
            try {
              const account = await AccountModel.findById(accountId, true);
              if (account && !account.stripe_customer_id) {
                await AccountModel.update(accountId, {
                  stripe_customer_id: subscription.customer,
                }, true); // Use admin client
                console.log('Updated account with stripe_customer_id from subscription:', accountId, subscription.customer);
              }
            } catch (err) {
              console.error('Error ensuring account has stripe_customer_id:', err);
            }
          }
          
          // Check if subscription already exists (using Stripe subscription ID as id)
          const existingSubscription = await SubscriptionModel.findById(subscription.id);
          
          if (existingSubscription) {
            console.log('Subscription already exists, updating...');
            await SubscriptionModel.update(subscription.id, {
              status: subscription.status,
              stripe_customer_id: subscription.customer, // Ensure stripe_customer_id is set
              product_id: subscriptionDataFromStripe.product_id,
              amount: subscriptionDataFromStripe.amount,
              currency: subscriptionDataFromStripe.currency,
              billing_cycle: subscriptionDataFromStripe.billing_cycle,
            });
          } else {
            // Create new subscription in Supabase with Stripe subscription ID as id
            const subscriptionData = {
              id: subscription.id, // Use Stripe subscription ID as the primary key
              account_id: accountId,
              status: subscription.status,
              stripe_customer_id: subscription.customer,
              product_id: subscriptionDataFromStripe.product_id,
              amount: subscriptionDataFromStripe.amount,
              currency: subscriptionDataFromStripe.currency,
              billing_cycle: subscriptionDataFromStripe.billing_cycle,
            };
            
            try {
              await SubscriptionModel.create(subscriptionData);
              console.log('Subscription created in Supabase:', subscription.id);
            } catch (createErr) {
              // If duplicate key error, subscription was created by another webhook, try to update instead
              if (createErr.message && createErr.message.includes('duplicate key')) {
                console.log('Subscription already exists (duplicate key), updating instead...');
                await SubscriptionModel.update(subscription.id, {
                  status: subscription.status,
                  stripe_customer_id: subscription.customer, // Ensure stripe_customer_id is set
                  product_id: subscriptionDataFromStripe.product_id,
                  amount: subscriptionDataFromStripe.amount,
                  currency: subscriptionDataFromStripe.currency,
                  billing_cycle: subscriptionDataFromStripe.billing_cycle,
                });
                console.log('Subscription updated in Supabase (after duplicate key error):', subscription.id);
              } else {
                throw createErr;
              }
            }
          }
        } catch (err) {
          console.error('Error creating subscription in Supabase:', err);
        }
        break;
      
      case 'customer.subscription.updated':
      case 'subscription.updated':
        const updatedSubscription = event.data.object;
        console.log('Subscription updated!', updatedSubscription.id);
        
        try {
          // Find the subscription in our database using Stripe subscription ID
          // The subscription ID in our database is the Stripe subscription ID
          // Pass null as userToken to use admin client
          const existingSubscription = await SubscriptionModel.findById(updatedSubscription.id, null);
          
          if (!existingSubscription) {
            console.error('Subscription not found in database:', updatedSubscription.id);
            console.log('Skipping subscription update - subscription does not exist in database');
            return;
          }
          
          // Stage 1: Check if subscription is scheduled for cancellation
          if (updatedSubscription.cancel_at_period_end === true) {
            console.log('Subscription scheduled for cancellation:', updatedSubscription.id);
            
            // Update subscription status to "scheduled_cancellation"
            // This is equivalent to PUT /api/subscriptions/:id
            await SubscriptionModel.update(updatedSubscription.id, {
              status: 'scheduled_cancellation',
            }, null);
            console.log('Subscription marked as scheduled_cancellation:', updatedSubscription.id);
            
            // Update account subscription_status to "scheduled_cancellation"
            // Features remain active until period ends
            if (existingSubscription.account_id) {
              try {
                await AccountModel.update(existingSubscription.account_id, {
                  subscription_status: 'scheduled_cancellation',
                }, true); // Use admin client
                console.log('Updated account subscription_status to scheduled_cancellation');
              } catch (err) {
                console.error('Error updating account subscription_status:', err);
              }
            }
            return;
          }
          
          // Regular subscription update (plan change, etc.)
          // Extract subscription data from Stripe (product_id, amount, currency, billing_cycle)
          const subscriptionDataFromStripe = extractSubscriptionData(updatedSubscription);
          
          console.log('Extracted subscription data from Stripe:', {
            product_id: subscriptionDataFromStripe.product_id,
            amount: subscriptionDataFromStripe.amount,
            currency: subscriptionDataFromStripe.currency,
            billing_cycle: subscriptionDataFromStripe.billing_cycle,
          });
          
          // Update subscription with new product_id, billing_cycle, amount, currency
          // This is equivalent to PUT /api/subscriptions/:id
          const updateData = {
            status: updatedSubscription.status,
            stripe_customer_id: updatedSubscription.customer, // Ensure stripe_customer_id is always set
            product_id: subscriptionDataFromStripe.product_id,
            amount: subscriptionDataFromStripe.amount,
            currency: subscriptionDataFromStripe.currency,
            billing_cycle: subscriptionDataFromStripe.billing_cycle,
          };
          
          // Update subscription using the model (equivalent to PUT /api/subscriptions/:id)
          // Pass null as userToken to use admin client
          await SubscriptionModel.update(updatedSubscription.id, updateData, null);
          console.log('Subscription updated in database:', updatedSubscription.id);
          
          // Get product name from products table if product_id exists
          let productName = null;
          if (subscriptionDataFromStripe.product_id) {
            try {
              const product = await ProductModel.findById(subscriptionDataFromStripe.product_id, true); // Use admin client
              if (product && product.name) {
                productName = product.name.toLowerCase(); // Normalize to lowercase (starter, growth, pro)
                console.log('Found product name:', productName);
              } else {
                console.warn('Product not found or missing name:', subscriptionDataFromStripe.product_id);
              }
            } catch (err) {
              console.error('Error fetching product:', err);
            }
          }
          
          // Update account with new plan and subscription status based on product name
          // This updates the account's feature access based on the new product
          if (existingSubscription.account_id) {
            try {
              const accountUpdateData = {
                subscription_status: updatedSubscription.status, // active, trialing, past_due, etc.
              };
              
              if (productName) {
                accountUpdateData.plan = productName;
              }
              
              await AccountModel.update(existingSubscription.account_id, accountUpdateData, true); // Use admin client
              console.log('Updated account with plan and subscription_status:', {
                accountId: existingSubscription.account_id,
                plan: productName,
                subscription_status: updatedSubscription.status,
              });
            } catch (err) {
              console.error('Error updating account with plan:', err);
            }
          } else {
            console.warn('Could not update account - account_id not found in subscription');
          }
        } catch (err) {
          console.error('Error updating subscription in Supabase:', err);
        }
        break;
      
      case 'customer.subscription.deleted':
      case 'subscription.deleted':
        const deletedSubscription = event.data.object;
        console.log('Subscription deleted!', deletedSubscription.id);
        
        try {
          // Stage 2: Find subscription by Stripe subscription ID (which is the id in our table)
          const existingSubscription = await SubscriptionModel.findById(deletedSubscription.id, null);
          
          if (!existingSubscription) {
            console.warn('Subscription not found for deletion:', deletedSubscription.id);
            return;
          }
          
          // Action 1: Update subscription status
          // This is equivalent to PUT /api/subscriptions/:id
            await SubscriptionModel.update(deletedSubscription.id, {
            status: 'canceled',
          }, null);
          console.log('Subscription marked as canceled in Supabase:', deletedSubscription.id);
          
          // Action 2: Update account to disable features
          // This is equivalent to PUT /api/accounts/:id
          if (existingSubscription.account_id) {
            try {
              // Set plan to null and subscription_status to canceled to disable premium features
              await AccountModel.update(existingSubscription.account_id, {
                plan: null, // or 'free' if you want to explicitly set it to free
                subscription_status: 'canceled',
              }, true); // Use admin client
              console.log('Updated account to disable features:', {
                accountId: existingSubscription.account_id,
                plan: null,
                subscription_status: 'canceled',
              });
            } catch (err) {
              console.error('Error updating account to disable features:', err);
            }
          } else {
            console.warn('Could not update account - account_id not found in subscription');
          }
        } catch (err) {
          console.error('Error updating deleted subscription in Supabase:', err);
        }
        break;
      
      // ... handle other event types
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    // Return a response to acknowledge receipt of the event
    res.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook event:', error);
    res.status(500).json({ error: 'Error processing webhook' });
  }
};

// Create checkout session
const createCheckoutSessionHandler = async (req, res) => {
  try {
    // Get authenticated user from middleware
    const userId = req.user.id;
    
    // Get plan name or price ID from request body
    const { plan, priceId } = req.body;
    
    console.log('Creating checkout session for user:', userId, 'plan:', plan, 'priceId:', priceId);
    
    // Fetch account by user_id
    const account = await AccountModel.findByUserId(userId, req.token);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found. Please complete your account setup first.' });
    }
    
    const accountId = account.id;
    const stripeCustomerId = account.stripe_customer_id || null;
    
    console.log('Account found:', { accountId, stripeCustomerId });
    
    // Determine price ID based on plan name or use provided priceId
    let finalPriceId = priceId;
    if (!finalPriceId && plan) {
      // Map plan names to price IDs
      const planPriceMap = {
        'starter': 'price_1SqBoKAqRjdq0Vxw62hjYe5k',
        'growth': 'price_1SrCnqAqRjdq0VxwYjrHZoY2',
        'pro': 'price_1SrCoEAqRjdq0VxwxbY0z5sS',
      };
      finalPriceId = planPriceMap[plan.toLowerCase()];
    }
    
    // Default to Starter plan if no plan or priceId provided
    if (!finalPriceId) {
      finalPriceId = 'price_1SqBoKAqRjdq0Vxw62hjYe5k'; // Starter plan default
    }
    
    console.log('Using price ID:', finalPriceId);
    
    // Build success URL - Stripe will redirect to frontend after successful payment
    // Use FRONTEND_URL from env or construct from request origin
    let frontendUrl = process.env.FRONTEND_URL || 
                     (req.headers.origin ? new URL(req.headers.origin).origin : `${req.protocol}://${req.get('host').replace(':3000', ':5001')}`);
    
    // Remove trailing slash from frontendUrl if present
    frontendUrl = frontendUrl.replace(/\/+$/, '');
    
    const successUrl = `${frontendUrl}/dashboard`;
    
    console.log('Success URL:', successUrl);
    
    // Create checkout session
    const session = await createCheckoutSession({
      priceId: finalPriceId,
      quantity: 1,
      mode: 'subscription',
      successUrl: successUrl,
      clientReferenceId: accountId,
      customerId: stripeCustomerId,
    });
    
    res.json({ 
      sessionId: session.id,
      url: session.url 
    });
  } catch (error) {
    console.error('Error in createCheckoutSessionHandler:', error);
    res.status(500).json({ error: error.message });
  }
};

// Create customer portal session handler
const createCustomerPortalSessionHandler = async (req, res) => {
  try {
    // req.user is set by the validateToken middleware
    const userId = req.user.id;
    
    // Get the account for the current user
    const account = await AccountModel.findByUserId(userId, req.token);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found for this user' });
    }
    
    if (!account.stripe_customer_id) {
      return res.status(400).json({ error: 'No Stripe customer ID found for this account. Please subscribe to a plan first.' });
    }
    
    // Get return URL from request body or use default
    const returnUrl = req.body.return_url || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings`;
    
    console.log('Creating customer portal session for account:', {
      accountId: account.id,
      stripeCustomerId: account.stripe_customer_id,
      returnUrl,
    });
    
    // Create customer portal session
    const session = await createCustomerPortalSession({
      customer: account.stripe_customer_id,
      returnUrl: returnUrl,
    });
    
    res.json({ 
      sessionId: session.id,
      url: session.url 
    });
  } catch (error) {
    console.error('Error in createCustomerPortalSessionHandler:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  handleStripeWebhook,
  createCheckoutSessionHandler,
  createCustomerPortalSessionHandler,
};
