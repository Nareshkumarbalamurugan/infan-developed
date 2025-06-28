
import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { updateWallet } from '../utils/wallet.js';
import admin from 'firebase-admin';

dotenv.config();

const router = express.Router();


// Firebase Auth middleware
async function verifyFirebaseToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }
  const idToken = authHeader.split(' ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = decodedToken;
    next();
  } catch (err) {
    console.error('Firebase Auth error:', err);
    return res.status(401).json({ error: 'Invalid Firebase ID token' });
  }
}

// Razorpay payment.captured webhook (NO Firebase Auth, for Razorpay server)
router.post(
  '/razorpay',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    const body = req.body;

    // Verify signature
    const expected = crypto
      .createHmac('sha256', secret)
      .update(req.body)
      .digest('hex');

    if (signature !== expected) {
      console.error('Invalid webhook signature');
      return res.status(400).send('Invalid signature');
    }

    try {
      const event = JSON.parse(body);
      if (event.event === 'payment.captured') {
        const payment = event.payload.payment.entity;
        const creatorId = payment.notes.creatorId;
        const amount = payment.amount / 100;
        await updateWallet(creatorId, amount);
        console.log('Wallet updated for creator:', creatorId);
      }
      res.status(200).send('Webhook received');
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook error');
    }
  }
);

export default router;
