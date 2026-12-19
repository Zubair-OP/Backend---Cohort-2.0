import Stripe from 'stripe';
import { config } from '../config/config.js';

// Retries cover brief network failures between Render and Stripe; the SDK sends an
// idempotency key with each retried POST, so a retry can never charge twice.
const stripe = new Stripe(config.STRIPE_SECRET_KEY, {
  maxNetworkRetries: 2,
  timeout: 20000,
});

export const createPaymentIntent = async ({ amount, currency = 'usd', metadata = {} }) => {
  return stripe.paymentIntents.create({
    amount,
    currency,
    metadata,
    // Card and wallet payments only: a redirect-based method would need a return URL
    // and can leave the order waiting on a page the buyer never comes back to.
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
  });
};

export const updatePaymentIntent = async (paymentIntentId, { amount, metadata }) => {
  return stripe.paymentIntents.update(paymentIntentId, { amount, metadata });
};

export const cancelPaymentIntent = async (paymentIntentId) => {
  return stripe.paymentIntents.cancel(paymentIntentId);
};

// Used in webhook handler to verify the event came from Stripe
export const constructWebhookEvent = (rawBody, signature) => {
  return stripe.webhooks.constructEvent(rawBody, signature, config.STRIPE_WEBHOOK_SECRET);
};

export const retrievePaymentIntent = async (paymentIntentId) => {
  return stripe.paymentIntents.retrieve(paymentIntentId);
};
