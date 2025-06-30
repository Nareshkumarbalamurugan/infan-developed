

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

        // Extract viewerId/email and contentId from paymentData or order meta/notes
        const orderMeta = paymentData.order_meta || {};
        const notes = paymentData.order_note || {};
        // Try to get contentId and viewerId/email
        let contentId = orderMeta.return_url ? (new URL(orderMeta.return_url)).searchParams.get('contentId') : null;
        if (!contentId && notes.contentId) contentId = notes.contentId;
        // You may need to adjust this depending on how you pass viewer info
        const viewerId = paymentData.customer_details?.customer_email || paymentData.customer_details?.customer_id;
        if (contentId && viewerId) {
          // Add unlock record to Firestore
          await db.collection('unlocks').add({
            viewerId,
            contentId,
            unlockedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
      }
      res.status(200).send('OK');
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook error');
    }
  }
);

export default router;
