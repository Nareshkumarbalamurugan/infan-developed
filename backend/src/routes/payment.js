import express from 'express';

import axios from 'axios';
import dotenv from 'dotenv';
import { updateWallet } from '../utils/wallet.js';
import { db, admin } from '../lib/db.js';

dotenv.config();

const router = express.Router();


// Test GET route
router.get('/', (req, res) => {
  res.send('Payment API is working');
});

// Create Cashfree order
router.post('/order', async (req, res) => {
  try {
    const { amount, creatorId, notes } = req.body;
    // Sanitize customer_id for Cashfree (alphanumeric, underscore, hyphen only)
    let customerId = creatorId || 'demo_creator';
    customerId = String(customerId).replace(/[^a-zA-Z0-9_-]/g, '_');
    // Use production endpoint for production keys
    const endpoint = 'https://api.cashfree.com/pg/orders';

    // Store important data in order_note as JSON for webhook processing
    const orderNote = JSON.stringify({
      contentId: notes?.contentId || notes?.contentID || notes?.id || '',
      contentTitle: notes?.contentTitle || '',
      creatorId: creatorId,
      viewerEmail: notes?.viewerEmail || 'test@example.com'
    });

    const response = await axios.post(
      endpoint,
      {
        order_amount: amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: customerId,
          customer_email: notes?.viewerEmail || 'test@example.com',
          customer_phone: '9999999999'
        },
        order_meta: {
          // Pass contentId as a query param so frontend can redirect to the unlocked content
          return_url: `https://infan.onrender.com/payment-success?contentId=${encodeURIComponent(notes?.contentId || notes?.contentID || notes?.id || '')}`,
        },
        order_note: orderNote,
      },
      {
        headers: {
          'x-client-id': process.env.CASHFREE_APP_ID,
          'x-client-secret': process.env.CASHFREE_SECRET_KEY,
          'x-api-version': '2022-09-01',
          'Content-Type': 'application/json',
        },
      }
    );
    console.log('Cashfree order response:', response.data);
    // Save order metadata for webhook lookup using db (not admin.firestore())
    await db.collection('orderMeta').doc(response.data.order_id).set({
      contentId: notes?.contentId || notes?.contentID || notes?.id || '',
      creatorId,
      viewerEmail: notes?.viewerEmail || 'test@example.com',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('Saved orderMeta for order_id:', response.data.order_id, 'with contentId:', notes?.contentId || notes?.contentID || notes?.id || '');
    res.json(response.data);
  } catch (err) {
    if (err.response) {
      console.error('Order creation error:', err.response.data);
      res.status(500).json({ error: 'Order creation failed', details: err.response.data });
    } else {
      console.error('Order creation error:', err);
      res.status(500).json({ error: 'Order creation failed', details: err.message });
    }
  }
});

export default router;
