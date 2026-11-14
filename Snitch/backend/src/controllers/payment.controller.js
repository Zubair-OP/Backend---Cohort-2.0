import Cart from '../models/cart.model.js';
import PaymentModel from '../models/payment.model.js';
import {
  cancelPaymentIntent,
  createPaymentIntent,
  constructWebhookEvent,
  retrievePaymentIntent,
} from '../services/payment.services.js';

const CANCELABLE_PAYMENT_INTENT_STATUSES = new Set([
  'requires_payment_method',
  'requires_capture',
  'requires_confirmation',
  'requires_action',
  'processing',
  'expired',
]);

function sameCartItem(item, orderItem) {
  const itemProductId = item.product?._id?.toString() || item.product?.toString();
  const orderProductId = orderItem.productId?.toString();
  const itemVariantId = item.variant?.toString() || null;
  const orderVariantId = orderItem.variantId?.toString() || null;

  return itemProductId === orderProductId && itemVariantId === orderVariantId;
}

function removePaidItemsFromCart(cart, orderItems) {
  for (const orderItem of orderItems) {
    const cartItem = cart.items.find((item) => sameCartItem(item, orderItem));
    if (!cartItem) continue;

    cartItem.quantity -= orderItem.quantity;
  }

  cart.items = cart.items.filter((item) => item.quantity > 0);
}

// POST /api/payments/create-intent
export const createPayment = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await Cart.findOne({ user: userId }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const existingPending = await PaymentModel.findOne({ userId, status: 'pending' });
    if (existingPending) {
      if (existingPending.stripePaymentIntentId) {
        const existingIntent = await retrievePaymentIntent(
          existingPending.stripePaymentIntentId,
        );

        if (existingIntent.status === 'succeeded') {
          existingPending.status = 'successful';
          await existingPending.save();
          removePaidItemsFromCart(cart, existingPending.orderItems);
          await cart.save();
        }

        if (CANCELABLE_PAYMENT_INTENT_STATUSES.has(existingIntent.status)) {
          await cancelPaymentIntent(existingPending.stripePaymentIntentId);
        }

        if (existingIntent.status === 'succeeded') {
          // The paid items were removed above; remaining items belong to a new checkout.
        } else if (existingIntent.status === 'canceled') {
          existingPending.status = 'cancelled';
        } else if (existingIntent.status === 'requires_payment_method') {
          existingPending.status = 'failed';
        } else {
          existingPending.status = 'cancelled';
        }
      } else {
        existingPending.status = 'cancelled';
      }

      await existingPending.save();
    }

    if (cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const totalAmount = cart.items.reduce((sum, item) => {
      const unitPrice = item.price?.amount ?? item.product?.price?.amount ?? 0;
      return sum + unitPrice * item.quantity;
    }, 0);

    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'Invalid cart total' });
    }

    const paymentIntent = await createPaymentIntent({
      // Stripe requires amount in smallest currency unit (cents for USD).
      // PKR is not supported by Stripe, so USD is used for Stripe transactions.
      amount: Math.round(totalAmount * 100),
      currency: 'usd',
      metadata: { userId: userId.toString() },
    });

    const orderItems = cart.items.map((item) => ({
      productId: item.product._id,
      variantId: item.variant ?? undefined,
      quantity: item.quantity,
      price: item.price,
      description: item.product.description,
      images: item.product.images?.slice(0, 1),
    }));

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
    });
  } catch (error) {
    console.error('[createPayment]', error);
    return res.status(500).json({ message: 'Failed to initiate payment' });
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
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const paymentIntent = event.data.object;

  try {
    if (event.type === 'payment_intent.succeeded') {
      const payment = await PaymentModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id },
        { status: 'successful' },
        { new: true }
      );

      // Cart sirf tab clear hogi jab payment Stripe se confirm ho —
      // orderItems PaymentModel mein already saved hain, data loss nahi hoga
      if (payment) {
        await Cart.findOneAndUpdate(
          { user: payment.userId },
          { $set: { items: [] } }
        );
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      await PaymentModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id },
        { status: 'failed' }
      );
      // Cart intact rehti hai — user dobara try kar sake
    } else if (event.type === 'payment_intent.canceled') {
      await PaymentModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id },
        { status: 'cancelled' }
      );
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[Webhook] DB update error:', err);
    return res.status(500).json({ message: 'Webhook processing failed' });
  }
};

// GET /api/payments/:paymentId
export const getPaymentStatus = async (req, res) => {
  try {
    const payment = await PaymentModel.findOne({
      _id: req.params.paymentId,
      userId: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    return res.status(200).json({ payment });
  } catch (err) {
    console.error('[getPaymentStatus]', err);
    return res.status(500).json({ message: 'Failed to fetch payment' });
  }
};
