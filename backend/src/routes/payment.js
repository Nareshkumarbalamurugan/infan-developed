import express from 'express';
import Razorpay from 'razorpay';
import dotenv from 'dotenv';
import { updateWallet } from '../utils/wallet.js';

dotenv.config();

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


// Test GET route
router.get('/', (req, res) => {
  res.send('Payment API is working');
});

// Create Razorpay order
router.post('/order', async (req, res) => {
  try {
    const { amount, currency = 'INR', creatorId, notes } = req.body;
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100), // in paise
      currency,
      notes: { creatorId, ...notes },
    });
    res.json(order);
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Order creation failed' });
  }
});

export default router;
