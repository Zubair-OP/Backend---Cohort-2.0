import mongoose from 'mongoose';
import Cart from '../models/cart.model.js';
import PaymentModel from '../models/payment.model.js';
import {
  cancelPaymentIntent,
  createPaymentIntent,
  constructWebhookEvent,
  retrievePaymentIntent,
  updatePaymentIntent,
} from '../services/payment.services.js';

// A pending PaymentIntent in one of these states has not been paid and can take a new amount,
// so the next checkout reuses it instead of cancelling it and creating another.
const REUSABLE_STATUSES = new Set(['requires_payment_method', 'requires_confirmation']);

const sameId = (a, b) => (a ? a.toString() : null) === (b ? b.toString() : null);

function removePaidItemsFromCart(cart, orderItems) {
  for (const orderItem of orderItems) {
    const cartItem = cart.items.find(
      (item) => sameId(item.product?._id || item.product, orderItem.productId)
        && sameId(item.variant, orderItem.variantId),
    );
    if (cartItem) cartItem.quantity -= orderItem.quantity;
  }
  cart.items = cart.items.filter((item) => item.quantity > 0);
}

/**
 * Marks the order paid once, whichever server-side check comes first: the signed Stripe
 * webhook, or the server asking Stripe while the buyer waits on the success page.
 * Both read the same PaymentIntent from Stripe, so they can never disagree. The order is
 * only marked paid when Stripe says "succeeded" for the exact amount and currency charged;
 * the browser's own report is never trusted. Only the items that were paid for leave the cart.
 */
async function markPaymentSucceeded(paymentIntent, source) {
  if (paymentIntent?.status !== 'succeeded') return null;

  const pending = await PaymentModel.findOne({ stripePaymentIntentId: paymentIntent.id });
  if (!pending || pending.status === 'successful') return null;

  const expected = Math.round(pending.price.amount * 100);
  const received = paymentIntent.amount_received ?? paymentIntent.amount;
  if (received !== expected || paymentIntent.currency !== 'usd') {
    console.error(
      `[payment] ${pending._id} NOT confirmed: Stripe received ${received} ${paymentIntent.currency}, expected ${expected} usd`,
    );
    return null;
  }

  // The status filter makes this atomic: if the webhook and the status check race, one wins.
  const payment = await PaymentModel.findOneAndUpdate(
    { _id: pending._id, status: { $ne: 'successful' } },
    { $set: { status: 'successful', confirmedBy: source, confirmedAt: new Date() } },
    { new: true },
  );
  if (!payment) return null;

  console.log(`[payment] ${payment._id} confirmed by ${source}`);
  const cart = await Cart.findOne({ user: payment.userId });
  if (cart) {
    removePaidItemsFromCart(cart, payment.orderItems);
    await cart.save();
  }
  return payment;
}

/** Builds the order from the cart using current prices, and checks stock. */
function buildOrder(cart) {
  const orderItems = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product || (product.status && product.status !== 'published')) {
      return { error: 'An item in your cart is no longer available. Please review your cart.' };
    }

    const variant = item.variant ? product.variants.id(item.variant) : null;
    if (item.variant && !variant) {
      return { error: `The selected option of "${product.title}" is no longer available.` };
    }

    const stock = variant ? variant.stock ?? 0 : product.stock ?? Infinity;
    if (item.quantity > stock) {
      return { error: `Only ${stock} of "${product.title}" left in stock.` };
    }

    const price = variant?.price?.amount != null ? variant.price : product.price;
    orderItems.push({
      productId: product._id,
      variantId: variant?._id,
      quantity: item.quantity,
      price: { amount: price.amount, currency: price.currency || 'PKR' },
      description: product.title,
      images: (variant?.images?.length ? variant.images : product.images)?.slice(0, 1).map(({ url }) => ({ url })),
    });
  }

  const totalAmount = orderItems.reduce((sum, item) => sum + item.price.amount * item.quantity, 0);
  return { orderItems, totalAmount };
}

// POST /api/payments/create-intent
export const createPayment = async (req, res) => {
  try {
    const userId = req.user._id;

    let cart = await Cart.findOne({ user: userId }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    let reusable = null;
    const pending = await PaymentModel.findOne({ userId, status: 'pending' }).sort({ createdAt: -1 });
    if (pending?.stripePaymentIntentId) {
      const intent = await retrievePaymentIntent(pending.stripePaymentIntentId);

      if (intent.status === 'succeeded') {
        // Paid, but the webhook has not arrived yet: settle it now.
        await markPaymentSucceeded(intent, 'stripe_api');
        cart = await Cart.findOne({ user: userId }).populate('items.product');
      } else if (intent.status === 'processing') {
        return res.status(409).json({ message: 'Your previous payment is still processing. Please wait a moment.' });
      } else if (REUSABLE_STATUSES.has(intent.status)) {
        reusable = { payment: pending, intent };
      } else {
        if (intent.status !== 'canceled') {
          await cancelPaymentIntent(intent.id).catch((err) => console.warn('[createPayment] cancel failed:', err.message));
        }
        pending.status = 'cancelled';
        await pending.save();
      }
    } else if (pending) {
      pending.status = 'cancelled';
      await pending.save();
    }

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const { orderItems, totalAmount, error } = buildOrder(cart);
    if (error) {
      return res.status(400).json({ message: error });
    }
    if (!(totalAmount > 0)) {
      return res.status(400).json({ message: 'Invalid cart total' });
    }

    // Prices are stored in PKR; the Stripe test account charges USD, so the same number
    // is charged in cents of USD (e.g. Rs 1,999 → $1,999.00 in test mode).
    const amount = Math.round(totalAmount * 100);
    const metadata = { userId: userId.toString() };

    if (reusable) {
      const { payment, intent } = reusable;
      const updated = intent.amount === amount ? intent : await updatePaymentIntent(intent.id, { amount, metadata });
      payment.price = { amount: totalAmount, currency: 'PKR' };
      payment.orderItems = orderItems;
      await payment.save();

      return res.status(200).json({
        message: 'Payment intent ready',
        clientSecret: updated.client_secret,
        paymentId: payment._id,
        amount: totalAmount,
      });
    }

    const paymentIntent = await createPaymentIntent({ amount, currency: 'usd', metadata });
    const payment = await PaymentModel.create({
      userId,
      stripePaymentIntentId: paymentIntent.id,
      status: 'pending',
      price: { amount: totalAmount, currency: 'PKR' },
      orderItems,
    });

    return res.status(201).json({
      message: 'Payment intent created successfully',
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id,
      amount: totalAmount,
    });
  } catch (error) {
    console.error('[createPayment]', error?.type || '', error?.message);
    const status = error?.type === 'StripeConnectionError' ? 503 : 500;
    return res.status(status).json({
      message: status === 503
        ? 'Payment service is not reachable right now. Please try again.'
        : 'Failed to initiate payment',
    });
  }
};

// POST /api/payments/webhook  (raw body — registered in app.js before express.json)
export const handleWebhook = async (req, res) => {
  const signature = req.headers['stripe-signature'];
  if (!signature) {
    return res.status(400).json({ message: 'Missing stripe-signature header' });
  }

  let event;
  try {
    event = constructWebhookEvent(req.body, signature);
  } catch (err) {
    console.error('[Webhook] Signature verification failed:', err.message);
    return res.status(400).json({ message: 'Invalid signature' });
  }

  const paymentIntent = event.data.object;

  try {
    if (event.type === 'payment_intent.succeeded') {
      await markPaymentSucceeded(paymentIntent, 'webhook');
    } else if (event.type === 'payment_intent.canceled') {
      await PaymentModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id, status: 'pending' },
        { $set: { status: 'cancelled' } },
      );
    }
    // payment_intent.payment_failed: the buyer can retry with the same intent, so the
    // order stays pending and the cart stays as it is.

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[Webhook] DB update error:', err);
    return res.status(500).json({ message: 'Webhook processing failed' });
  }
};

// GET /api/payments/:paymentId
// Asks Stripe directly while the order is pending, so the success page does not depend
// on the webhook having arrived (it can be late while Render wakes the server up).
export const getPaymentStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.paymentId)) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    let payment = await PaymentModel.findOne({
      _id: req.params.paymentId,
      userId: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    let stripeStatus = null;
    if (payment.status === 'pending' && payment.stripePaymentIntentId) {
      const intent = await retrievePaymentIntent(payment.stripePaymentIntentId);
      stripeStatus = intent.status;
      if (intent.status === 'succeeded') {
        payment = (await markPaymentSucceeded(intent, 'stripe_api')) || (await PaymentModel.findById(payment._id));
      } else if (intent.status === 'canceled') {
        payment.status = 'cancelled';
        await payment.save();
      }
    }

    return res.status(200).json({
      payment: {
        _id: payment._id,
        status: payment.status,
        confirmedBy: payment.confirmedBy,
        price: payment.price,
        orderItems: payment.orderItems,
        createdAt: payment.createdAt,
      },
      stripeStatus,
    });
  } catch (err) {
    console.error('[getPaymentStatus]', err?.message);
    return res.status(500).json({ message: 'Failed to fetch payment' });
  }
};
