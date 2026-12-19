import Stripe from 'stripe';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The database is replaced with in-memory fakes, so these tests never touch MongoDB or Stripe.
const db = vi.hoisted(() => ({ payment: null, cart: null }));

vi.mock('../src/models/payment.model.js', () => ({
  default: {
    findOne: vi.fn(async (query) =>
      db.payment && query.stripePaymentIntentId === db.payment.stripePaymentIntentId ? db.payment : null),
    findOneAndUpdate: vi.fn(async (query, update) => {
      const p = db.payment;
      if (!p || (query.status?.$ne && p.status === query.status.$ne)) return null;
      if (query.status && typeof query.status === 'string' && p.status !== query.status) return null;
      Object.assign(p, update.$set);
      return p;
    }),
  },
}));

vi.mock('../src/models/cart.model.js', () => ({
  default: { findOne: vi.fn(async () => db.cart), findOneAndUpdate: vi.fn() },
}));

const { default: app } = await import('../src/app.js');
const { config } = await import('../src/config/config.js');
const stripe = new Stripe(config.STRIPE_SECRET_KEY);

const PI = 'pi_test_123';
const PRODUCT = 'aaaaaaaaaaaaaaaaaaaaaaaa';

function sendEvent(type, object, { secret = config.STRIPE_WEBHOOK_SECRET } = {}) {
  const payload = JSON.stringify({ id: 'evt_test', object: 'event', type, data: { object } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return request(app)
    .post('/api/payments/webhook')
    .set('Content-Type', 'application/json')
    .set('stripe-signature', signature)
    .send(payload);
}

const succeeded = (amount) => ({ id: PI, object: 'payment_intent', status: 'succeeded', amount, amount_received: amount, currency: 'usd' });

beforeEach(() => {
  db.payment = {
    _id: 'pay1',
    userId: 'user1',
    stripePaymentIntentId: PI,
    status: 'pending',
    price: { amount: 5997, currency: 'PKR' },
    orderItems: [{ productId: PRODUCT, variantId: null, quantity: 3 }],
  };
  db.cart = {
    items: [
      { product: PRODUCT, variant: null, quantity: 3 },
      { product: 'bbbbbbbbbbbbbbbbbbbbbbbb', variant: null, quantity: 1 },
    ],
    save: vi.fn(),
  };
});

describe('Stripe webhook', () => {
  it('rejects an event that is not signed with the webhook secret', async () => {
    const res = await sendEvent('payment_intent.succeeded', succeeded(599700), { secret: 'whsec_wrong' });
    expect(res.status).toBe(400);
    expect(db.payment.status).toBe('pending');
  });

  it('marks the order paid only for the exact amount, and removes only the paid items', async () => {
    const res = await sendEvent('payment_intent.succeeded', succeeded(599700));
    expect(res.status).toBe(200);
    expect(db.payment.status).toBe('successful');
    expect(db.payment.confirmedBy).toBe('webhook');
    expect(db.cart.items).toHaveLength(1);
    expect(db.cart.items[0].product).toBe('bbbbbbbbbbbbbbbbbbbbbbbb');
  });

  it('does not mark the order paid when Stripe received a different amount', async () => {
    const res = await sendEvent('payment_intent.succeeded', succeeded(100));
    expect(res.status).toBe(200);
    expect(db.payment.status).toBe('pending');
    expect(db.cart.items).toHaveLength(2);
  });

  it('keeps the order pending after a failed attempt, so the buyer can retry', async () => {
    await sendEvent('payment_intent.payment_failed', { id: PI, object: 'payment_intent', status: 'requires_payment_method' });
    expect(db.payment.status).toBe('pending');
  });

  it('handles the same webhook twice without removing items twice', async () => {
    await sendEvent('payment_intent.succeeded', succeeded(599700));
    db.cart.items.push({ product: PRODUCT, variant: null, quantity: 2 });
    await sendEvent('payment_intent.succeeded', succeeded(599700));
    expect(db.cart.items.find((i) => i.product === PRODUCT).quantity).toBe(2);
  });
});
