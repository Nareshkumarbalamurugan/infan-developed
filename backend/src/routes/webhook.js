import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { updateWallet } from '../utils/wallet.js';
import { db } from '../lib/db.js';
import admin from 'firebase-admin';

dotenv.config();

const router = express.Router();

// Test endpoint to verify webhook is reachable
router.get('/', (req, res) => {
  res.json({
    status: 'Webhook endpoint is working',
    timestamp: new Date().toISOString(),
    message: 'Cashfree webhook endpoint is active and ready to receive webhooks',
    version: '2.0.0',
    updated: true
  });
});

// Verify Cashfree webhook signature
function verifyWebhookSignature(payload, signature, secretKey) {
  try {
    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  } catch (error) {
    console.error('Error verifying webhook signature:', error);
    return false;
  }
}

// Cashfree payment webhook
router.post(
  '/', // Changed from '/cashfree' to '/' so the route is /api/webhook
  express.raw({ type: 'application/json' }), // Use raw body for signature verification
  async (req, res) => {
    try {
      const payload = req.body.toString();
      const signature = req.headers['x-webhook-signature'] || req.headers['x-cashfree-signature'];

      console.log('Webhook received with signature:', signature);
      console.log('Webhook payload:', payload);

      // Verify webhook signature if secret is configured
      if (process.env.CASHFREE_WEBHOOK_SECRET && signature) {
        const isValid = verifyWebhookSignature(payload, signature, process.env.CASHFREE_WEBHOOK_SECRET);
        if (!isValid) {
          console.error('Invalid webhook signature');
          return res.status(401).send('Invalid signature');
        }
        console.log('Webhook signature verified successfully');
      } else {
        console.log('Skipping signature verification (no secret configured)');
      }

      // Parse the JSON payload
      const webhookData = JSON.parse(payload);
      console.log('Parsed webhook data:', JSON.stringify(webhookData, null, 2));

      // Cashfree sends payment status in req.body
      // Cashfree webhook compatibility: event can be in 'event' or 'type'
      const event = webhookData.event || webhookData.type;
      // paymentData can be in req.body.data.payment or req.body.data (for some webhooks)
      let paymentData = webhookData.data?.payment || webhookData.data?.order || webhookData.data;

      if ((event === 'PAYMENT_SUCCESS' || event === 'PAYMENT_SUCCESS_WEBHOOK') && paymentData) {
        // Extract viewerId/email and contentId from paymentData or order meta/notes
        // Try to get order_meta from paymentData or req.body.data.order_meta
        const orderMeta = paymentData.order_meta || webhookData.data?.order_meta || {};
        let contentId = null;
        let creatorId = null;
        let viewerId = null;

        // Try to get contentId from return_url
        if (orderMeta.return_url) {
          try {
            const url = new URL(orderMeta.return_url);
            contentId = url.searchParams.get('contentId');
            console.log('Extracted contentId from return_url:', contentId);
          } catch (e) {
            console.log('Error parsing return_url:', e.message);
            contentId = null;
          }
        }

        // Parse order_note as JSON to get stored data
        let notes = paymentData.order_note || webhookData.data?.order_note;
        let orderData = {};

        console.log('Raw order_note:', notes);

        if (typeof notes === 'string') {
          try {
            orderData = JSON.parse(notes);
            console.log('Parsed order_note:', orderData);
          } catch (e) {
            console.log('Error parsing order_note as JSON:', e.message);
            orderData = {};
          }
        }

        // Extract data from order_note JSON
        if (!contentId && orderData.contentId) {
          contentId = orderData.contentId;
          console.log('Extracted contentId from order_note:', contentId);
        }
        if (!creatorId && orderData.creatorId) {
          creatorId = orderData.creatorId;
          console.log('Extracted creatorId from order_note:', creatorId);
        }
        if (!viewerId && orderData.viewerEmail) {
          viewerId = orderData.viewerEmail;
          console.log('Extracted viewerEmail from order_note:', viewerId);
        }

        // If contentId or creatorId is still missing, fetch from Firestore using order_id
        if ((!contentId || !creatorId || !viewerId) && paymentData.order_id) {
          try {
            console.log('Looking up orderMeta for order_id:', paymentData.order_id);
            let metaDoc = await db.collection('orderMeta').doc(paymentData.order_id).get();
            if (!metaDoc.exists) {
              // Wait 500ms and try again (handle race condition)
              console.log('orderMeta not found, waiting 500ms and retrying...');
              await new Promise(res => setTimeout(res, 500));
              metaDoc = await db.collection('orderMeta').doc(paymentData.order_id).get();
            }
            if (metaDoc.exists) {
              const meta = metaDoc.data();
              if (!contentId && meta.contentId) contentId = meta.contentId;
              if (!creatorId && meta.creatorId) creatorId = meta.creatorId;
              if (!viewerId && meta.viewerEmail) viewerId = meta.viewerEmail;
              console.log('Fetched order meta from Firestore:', meta);
            } else {
              console.log('No orderMeta found for order_id:', paymentData.order_id);
            }
          } catch (err) {
            console.error('Error fetching orderMeta from Firestore:', err);
          }
        }

        // Use customer_email as viewerId if still missing
        const customerDetails = paymentData.customer_details || webhookData.data?.customer_details || {};
        if (!viewerId) viewerId = customerDetails.customer_email || customerDetails.customer_id;
        if (!creatorId) creatorId = customerDetails.customer_id;

        const amount = Number(paymentData.amount || paymentData.order_amount || paymentData.payment_amount);

        console.log('Processing payment:', {
          viewerId,
          contentId,
          creatorId,
          amount,
          event,
          customerDetails,
          orderData,
          orderMeta
        });

        if (contentId && viewerId && creatorId) {
          console.log('Creating unlock:', { viewerId, contentId });
          await db.collection('unlocks').add({
            viewerId,
            contentId,
            unlockedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          console.log('Unlock created successfully for viewer:', viewerId, 'and content:', contentId);

          // Create payment record for tracking
          if (amount) {
            console.log('Creating payment record:', { viewerId, amount, creatorId, contentId });
            await db.collection('payments').add({
              viewerId,
              creatorId,
              contentId,
              amount,
              paymentId: webhookData.data?.payment?.cf_payment_id || 'unknown',
              orderId: webhookData.data?.order?.order_id || 'unknown',
              paymentStatus: webhookData.data?.payment?.payment_status || 'SUCCESS',
              paymentMethod: webhookData.data?.payment?.payment_group || 'unknown',
              paymentTime: admin.firestore.FieldValue.serverTimestamp(),
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            console.log('Payment record created successfully for viewer:', viewerId, 'and content:', contentId);
          }
        } else {
          console.error('Missing contentId, creatorId, or viewerId', { contentId, creatorId, viewerId });
          // Log the full webhook data for debugging
          console.log('Full webhook data for debugging:', JSON.stringify(webhookData, null, 2));
          return res.status(400).send('Missing contentId, creatorId, or viewerId');
        }

        // Revenue split: add 88% to creator's wallet
        if (creatorId && amount) {
          const creatorShare = Math.round(amount * 0.88);
          console.log('Updating creator wallet:', { creatorId, creatorShare, amount });
          try {
            await updateWallet(creatorId, creatorShare);
            console.log('Creator wallet updated successfully');
          } catch (walletErr) {
            console.error('Failed to update wallet:', walletErr);
            return res.status(500).send('Failed to update wallet: ' + walletErr.message);
          }
        } else {
          console.error('Missing creatorId or amount for wallet update', { creatorId, amount });
        }
      } else {
        console.log('Webhook event not processed:', { event, hasPaymentData: !!paymentData });
      }

      res.status(200).send('OK');
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook error');
    }
  }
);

export default router;

