import express from 'express';
import { authenticateBuyer } from '../middleware/auth.middlleware.js';
import { createPayment, getPaymentStatus } from '../controllers/payment.controller.js';
import { paymentLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.post('/create-intent', authenticateBuyer, paymentLimiter, createPayment);
router.get('/:paymentId', authenticateBuyer, getPaymentStatus);

export default router;
