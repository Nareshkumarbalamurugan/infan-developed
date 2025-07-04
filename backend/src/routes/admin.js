import express from 'express';
import { db, admin as fbAdmin } from '../lib/db.js';
import axios from 'axios';
import { parse } from 'json2csv';
import { deductWallet } from '../utils/wallet.js';

const router = express.Router();
const ADMIN_EMAIL = 'nareshkumarbalamurugan@gmail.com';

function requireAdmin(req, res, next) {
    if (req.headers['x-admin-email'] !== ADMIN_EMAIL) {
        return res.status(403).json({ error: 'Forbidden' });
    }
    next();
}

// Manual unlock
router.post('/manual-unlock', requireAdmin, async (req, res) => {
    try {
        const { viewerId, contentId, creatorId } = req.body;
        if (!viewerId || !contentId) return res.status(400).json({ error: 'Missing viewerId or contentId' });
        await db.collection('unlocks').add({
            viewerId,
            contentId,
            unlockedAt: fbAdmin.firestore.FieldValue.serverTimestamp(),
        });
        // Optionally create a payment record
        if (creatorId) {
            await db.collection('payments').add({
                viewerId,
                creatorId,
                contentId,
                amount: 0,
                paymentId: 'manual_admin',
                orderId: 'manual_admin',
                paymentStatus: 'MANUAL',
                paymentMethod: 'manual',
                paymentTime: fbAdmin.firestore.FieldValue.serverTimestamp(),
                createdAt: fbAdmin.firestore.FieldValue.serverTimestamp(),
            });
        }
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Refund (Cashfree)
router.post('/refund', requireAdmin, async (req, res) => {
    try {
        const { paymentId, amount, reason } = req.body;
        if (!paymentId || !amount) return res.status(400).json({ error: 'Missing paymentId or amount' });
        // Call Cashfree refund API
        const endpoint = `https://api.cashfree.com/pg/refunds`;
        const response = await axios.post(endpoint, {
            payment_id: paymentId,
            refund_amount: amount,
            refund_note: reason || 'Admin refund',
        }, {
            headers: {
                'x-client-id': process.env.CASHFREE_APP_ID,
                'x-client-secret': process.env.CASHFREE_SECRET_KEY,
                'x-api-version': '2022-09-01',
                'Content-Type': 'application/json',
            },
        });
        res.json(response.data);
    } catch (e) {
        res.status(500).json({ error: e.response?.data || e.message });
    }
});

// Edit user
router.patch('/user', requireAdmin, async (req, res) => {
    try {
        const { uid, ...fields } = req.body;
        if (!uid) return res.status(400).json({ error: 'Missing uid' });
        await db.collection('users').doc(uid).update(fields);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Edit content
router.patch('/content', requireAdmin, async (req, res) => {
    try {
        const { id, ...fields } = req.body;
        if (!id) return res.status(400).json({ error: 'Missing id' });
        await db.collection('contents').doc(id).update(fields);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Ban user
router.post('/ban-user', requireAdmin, async (req, res) => {
    try {
        const { uid, banned } = req.body;
        if (!uid) return res.status(400).json({ error: 'Missing uid' });
        await db.collection('users').doc(uid).update({ banned: banned !== false });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Ban content
router.post('/ban-content', requireAdmin, async (req, res) => {
    try {
        const { id, banned } = req.body;
        if (!id) return res.status(400).json({ error: 'Missing id' });
        await db.collection('contents').doc(id).update({ banned: banned !== false });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Export CSV
router.get('/export', requireAdmin, async (req, res) => {
    try {
        const { type } = req.query;
        let snap;
        if (type === 'users') snap = await db.collection('users').get();
        else if (type === 'payments') snap = await db.collection('payments').get();
        else if (type === 'content') snap = await db.collection('contents').get();
        else return res.status(400).json({ error: 'Invalid type' });
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const csv = parse(data);
        res.header('Content-Type', 'text/csv');
        res.attachment(`${type}.csv`);
        res.send(csv);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Analytics/Stats
router.get('/stats', requireAdmin, async (req, res) => {
    try {
        const [usersSnap, paymentsSnap, unlocksSnap, refundsSnap] = await Promise.all([
            db.collection('users').get(),
            db.collection('payments').get(),
            db.collection('unlocks').get(),
            db.collection('payments').where('paymentStatus', '==', 'REFUNDED').get(),
        ]);
        const totalUsers = usersSnap.size;
        const totalPayments = paymentsSnap.size;
        const totalRevenue = paymentsSnap.docs.reduce((sum, doc) => sum + (doc.data().amount || 0), 0);
        const totalUnlocks = unlocksSnap.size;
        const totalRefunds = refundsSnap.size;
        res.json({ totalUsers, totalPayments, totalRevenue, totalUnlocks, totalRefunds });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Paginated/filtered lists (example for users)
router.get('/users', requireAdmin, async (req, res) => {
    try {
        let q = db.collection('users');
        if (req.query.search) {
            // Only supports search by email for now
            q = q.where('email', '>=', req.query.search).where('email', '<=', req.query.search + '\uf8ff');
        }
        if (req.query.limit) q = q.limit(Number(req.query.limit));
        if (req.query.startAfter) {
            const doc = await db.collection('users').doc(req.query.startAfter).get();
            if (doc.exists) q = q.startAfter(doc);
        }
        const snap = await q.get();
        res.json(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// List withdrawals
router.get('/withdrawals', requireAdmin, async (req, res) => {
    try {
        const snap = await db.collection('withdrawals').orderBy('createdAt', 'desc').get();
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Mark withdrawal as paid
router.post('/withdrawals/mark-paid', requireAdmin, async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) return res.status(400).json({ error: 'Missing withdrawal id' });
        await db.collection('withdrawals').doc(id).update({ status: 'paid', paidAt: fbAdmin.firestore.FieldValue.serverTimestamp() });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Export withdrawals as CSV
router.get('/withdrawals/export', requireAdmin, async (req, res) => {
    try {
        const snap = await db.collection('withdrawals').orderBy('createdAt', 'desc').get();
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const csv = parse(data);
        res.header('Content-Type', 'text/csv');
        res.attachment('withdrawals.csv');
        res.send(csv);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Payment Done for withdrawal (deduct wallet)
router.post('/withdrawals/payment-done', requireAdmin, async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) return res.status(400).json({ error: 'Missing withdrawal id' });
        const doc = await db.collection('withdrawals').doc(id).get();
        if (!doc.exists) return res.status(404).json({ error: 'Withdrawal not found' });
        const { creator, amount } = doc.data();
        await deductWallet(creator, amount);
        await db.collection('withdrawals').doc(id).update({ status: 'paid', paidAt: fbAdmin.firestore.FieldValue.serverTimestamp() });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

export default router; 