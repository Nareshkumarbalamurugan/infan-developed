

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
  '/', // Changed from '/cashfree' to '/' so the route is /api/webhook
  express.json(),
  async (req, res) => {
    try {
      // Cashfree sends payment status in req.body
      // Cashfree webhook compatibility: event can be in 'event' or 'type'
      const event = req.body.event || req.body.type;
      // paymentData can be in req.body.data.payment or req.body.data (for some webhooks)
      let paymentData = req.body.data?.payment || req.body.data?.order || req.body.data;
      console.log('Webhook received:', JSON.stringify(req.body, null, 2));
      if ((event === 'PAYMENT_SUCCESS' || event === 'PAYMENT_SUCCESS_WEBHOOK') && paymentData) {
        // Extract viewerId/email and contentId from paymentData or order meta/notes
        // Try to get order_meta from paymentData or req.body.data.order_meta
        const orderMeta = paymentData.order_meta || req.body.data?.order_meta || {};
        let contentId = null;
        // Try to get contentId from return_url
        if (orderMeta.return_url) {
          try {
            contentId = (new URL(orderMeta.return_url)).searchParams.get('contentId');
          } catch (e) {
            contentId = null;
          }
        }
        // Fallback: try to parse order_note as JSON if it's a string
        let notes = paymentData.order_note || req.body.data?.order_note;
        if (typeof notes === 'string') {
          try {
            notes = JSON.parse(notes);
          } catch (e) {
            notes = {};
          }
        }
        if (!contentId && notes && notes.contentId) contentId = notes.contentId;
        // Use customer_email as viewerId
        // Try to get customer_details from paymentData or req.body.data.customer_details
        const customerDetails = paymentData.customer_details || req.body.data?.customer_details || {};
        const viewerId = customerDetails.customer_email || customerDetails.customer_id;
        // Get creatorId from notes or meta (adjust as per your order creation logic)
        const creatorId = notes.creatorId || notes.creatorID || notes.creator || null;
        const amount = Number(paymentData.amount || paymentData.order_amount || paymentData.payment_amount);

        if (contentId && viewerId) {
          console.log('Creating unlock:', { viewerId, contentId });
          await db.collection('unlocks').add({
            viewerId,
            contentId,
            unlockedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        } else {
          console.error('Missing contentId or viewerId', { contentId, viewerId });
        }

        // Revenue split: add 88% to creator's wallet
        if (creatorId && amount) {
          const creatorShare = Math.round(amount * 0.88);
          await updateWallet(creatorId, creatorShare);
          // Optionally: log commission for admin
          // const commission = amount - creatorShare;
          // await updateWallet('admin', commission);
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
