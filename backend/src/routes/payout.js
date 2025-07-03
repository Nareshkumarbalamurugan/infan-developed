import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';
import { getWallet, deductWallet } from '../utils/wallet.js';
import { db } from '../lib/db.js';

dotenv.config();

const router = express.Router();


const CASHFREE_PAYOUT_CLIENT_ID = process.env.CASHFREE_PAYOUT_CLIENT_ID;
const CASHFREE_PAYOUT_CLIENT_SECRET = process.env.CASHFREE_PAYOUT_CLIENT_SECRET;
let payoutToken = null;

// Helper: Get Cashfree Payout Auth Token
async function getPayoutToken() {
  if (payoutToken) return payoutToken;
  const res = await axios.post(
    'https://payout-gamma.cashfree.com/payout/v1/authorize',
    {
      client_id: CASHFREE_PAYOUT_CLIENT_ID,
      client_secret: CASHFREE_PAYOUT_CLIENT_SECRET
    }
  );
  payoutToken = res.data.data.token;
  return payoutToken;
}

// Helper: Add beneficiary (UPI)
async function addBeneficiary({ name, email, upi, phone, id }) {
  const token = await getPayoutToken();
  const res = await axios.post(
    'https://payout-gamma.cashfree.com/payout/v1/addBeneficiary',
    {
      beneId: id,
      name,
      email,
      phone,
      vpa: upi,
      address1: 'N/A',
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
}

// Submit UPI for payout
router.post('/submit-upi', async (req, res) => {
  try {
    const { name, email, upi, phone, id } = req.body;
    const result = await addBeneficiary({ name, email, upi, phone, id });
    res.json(result);
  } catch (err) {
    console.error('Payout contact error:', err.response?.data || err);
    res.status(500).json({ error: 'Beneficiary creation failed' });
  }
});

// Withdraw payout
router.post('/withdraw', async (req, res) => {
  try {
    const { creatorId, beneId, amount } = req.body;
    const wallet = await getWallet(creatorId);
    if (wallet < amount) return res.status(400).json({ error: 'Insufficient balance' });
    // Deduct wallet first
    await deductWallet(creatorId, amount);
    // Payout
    const token = await getPayoutToken();
    const payoutRes = await axios.post(
      'https://payout-gamma.cashfree.com/payout/v1/requestTransfer',
      {
        beneId,
        amount,
        transferId: `payout_${creatorId}_${Date.now()}`,
        transferMode: 'upi',
        remarks: 'Creator Payout',
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    res.json({ status: payoutRes.data.status, referenceId: payoutRes.data.data.referenceId });
  } catch (err) {
    console.error('Payout error:', err.response?.data || err);
    res.status(500).json({ error: 'Payout failed' });
  }
});

export default router;
