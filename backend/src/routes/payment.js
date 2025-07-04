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
          // Use {order_id} placeholder so Cashfree injects the real order_id in the return URL
          return_url: `https://infan.onrender.com/payment-success?contentId=${encodeURIComponent(notes?.contentId || notes?.contentID || notes?.id || '')}&order_id={order_id}`,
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

// Verify payment and unlock content (direct verification endpoint)
router.post('/verify-payment', async (req, res) => {
  try {
    const { order_id } = req.body;
    if (!order_id) return res.status(400).json({ error: 'Missing order_id' });

    // Fetch order details from Cashfree
    const endpoint = `https://api.cashfree.com/pg/orders/${order_id}`;
    const cfRes = await axios.get(endpoint, {
      headers: {
        'x-client-id': process.env.CASHFREE_APP_ID,
        'x-client-secret': process.env.CASHFREE_SECRET_KEY,
        'x-api-version': '2022-09-01',
        'Content-Type': 'application/json',
      },
    });
    const order = cfRes.data;
    // Check payment status
    if (order.order_status !== 'PAID' && order.order_status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Payment not completed', status: order.order_status });
    }
    // Get meta from Firestore
    const metaDoc = await db.collection('orderMeta').doc(order_id).get();
    if (!metaDoc.exists) {
      return res.status(404).json({ error: 'Order metadata not found' });
    }
    const meta = metaDoc.data();
    const contentId = meta.contentId;
    const creatorId = meta.creatorId;
    const viewerId = meta.viewerEmail;
    if (!contentId || !viewerId) {
      return res.status(400).json({ error: 'Missing contentId or viewerId in order metadata' });
    }
    // Check if unlock already exists
    const unlockSnap = await db.collection('unlocks')
      .where('viewerId', '==', viewerId)
      .where('contentId', '==', contentId)
      .limit(1).get();
    if (!unlockSnap.empty) {
      return res.json({ success: true, alreadyUnlocked: true });
    }
    // Create unlock
    await db.collection('unlocks').add({
      viewerId,
      contentId,
      purchaseDate: admin.firestore.FieldValue.serverTimestamp(),
      unlockedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    // Create payment record
    await db.collection('payments').add({
      viewerId,
      creatorId,
      contentId,
      amount: order.order_amount,
      paymentId: order.payments?.[0]?.cf_payment_id || 'verify_direct',
      orderId: order_id,
      paymentStatus: order.order_status,
      paymentMethod: order.payments?.[0]?.payment_method || 'unknown',
      paymentTime: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    // Update creator's wallet (add 88% of order amount)
    // await updateWallet(creatorId, order.order_amount); // Only webhook should update wallet
    return res.json({ success: true, unlocked: true });
  } catch (err) {
    console.error('Verify payment error:', err.response?.data || err);
    return res.status(500).json({ error: 'Verification failed', details: err.response?.data || err.message });
  }
});

// List all Firebase Auth users (admin only)
router.get('/admin/users', async (req, res) => {
  const ADMIN_EMAIL = 'nareshkumarbalamurugan@gmail.com';
  const requester = req.headers['x-admin-email'];
  if (requester !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const listAllUsers = async (nextPageToken, accum = []) => {
      const result = await admin.auth().listUsers(1000, nextPageToken);
      const users = accum.concat(result.users.map(u => ({
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        photoURL: u.photoURL,
        disabled: u.disabled,
        metadata: u.metadata,
        providerData: u.providerData
      })));
      if (result.pageToken) {
        return listAllUsers(result.pageToken, users);
      }
      return users;
    };
    const users = await listAllUsers();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list users', details: err.message });
  }
});

export default router;
