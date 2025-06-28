import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';
import { getWallet, deductWallet } from '../utils/wallet.js';

dotenv.config();

const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const razorpayAuth = {
  auth: {
    username: RAZORPAY_KEY_ID,
    password: RAZORPAY_KEY_SECRET,
  },
};

// Helper: Create or reuse contact
async function getOrCreateContact(name, email, upi) {
  // Search for contact by email (not directly supported, so always create for demo)
  const res = await axios.post(
    'https://api.razorpay.com/v1/contacts',
    {
      name,
      email,
      type: 'employee',
      reference_id: email,
    },
    razorpayAuth
  );
  return res.data.id;
}

// Helper: Create or reuse fund account
async function getOrCreateFundAccount(contactId, upi) {
  const res = await axios.post(
    'https://api.razorpay.com/v1/fund_accounts',
    {
      contact_id: contactId,
      account_type: 'vpa',
      vpa: { address: upi },
    },
    razorpayAuth
  );
  return res.data.id;
}

// Submit UPI for payout
router.post('/submit-upi', async (req, res) => {
  try {
    const { name, email, upi } = req.body;
    const contactId = await getOrCreateContact(name, email, upi);
    const fundAccountId = await getOrCreateFundAccount(contactId, upi);
    res.json({ contactId, fundAccountId });
  } catch (err) {
    console.error('Payout contact error:', err.response?.data || err);
    res.status(500).json({ error: 'Contact/fund account creation failed' });
  }
});

// Withdraw payout
router.post('/withdraw', async (req, res) => {
  try {
    const { creatorId, fundAccountId, amount } = req.body;
    const wallet = await getWallet(creatorId);
    if (wallet < amount) return res.status(400).json({ error: 'Insufficient balance' });
    // Deduct wallet first
    await deductWallet(creatorId, amount);
    // Payout
    const payoutRes = await axios.post(
      'https://api.razorpay.com/v1/payouts',
      {
        account_number: '2323230076543210', // Replace with your virtual account
        fund_account_id: fundAccountId,
        amount: Math.round(amount * 100),
        currency: 'INR',
        mode: 'UPI',
        purpose: 'payout',
        queue_if_low_balance: true,
      },
      razorpayAuth
    );
    res.json({ status: payoutRes.data.status, payoutId: payoutRes.data.id });
  } catch (err) {
    console.error('Payout error:', err.response?.data || err);
    res.status(500).json({ error: 'Payout failed' });
  }
});

export default router;
