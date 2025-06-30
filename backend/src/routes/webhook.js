

import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { updateWallet } from '../utils/wallet.js';
import { db } from '../lib/db.js';
import admin from 'firebase-admin';

dotenv.config();

const router = express.Router();

// Cashfree payment webhook
router.post(
  '/cashfree',
  express.json(),
  async (req, res) => {
    try {
      // Cashfree sends payment status in req.body
      const event = req.body.event;
      const paymentData = req.body.data?.payment;
      if (event === 'PAYMENT_SUCCESS' && paymentData) {
        // Update wallet, unlock content, etc.
        // Example: await updateWallet(paymentData.order_id, paymentData.amount);
      }
      res.status(200).send('OK');
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook error');
    }
  }
);

export default router;
