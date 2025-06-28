// RazorpayX payout automation script (standalone)
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const razorpayAuth = {
  auth: {
    username: RAZORPAY_KEY_ID,
    password: RAZORPAY_KEY_SECRET,
  },
};

export async function razorpayxPayout({ name, email, upi, amount }) {
  // 1. Create/reuse contact
  const contactRes = await axios.post(
    'https://api.razorpay.com/v1/contacts',
    { name, email, type: 'employee', reference_id: email },
    razorpayAuth
  );
  const contactId = contactRes.data.id;

  // 2. Create/reuse fund account
  const fundRes = await axios.post(
    'https://api.razorpay.com/v1/fund_accounts',
    { contact_id: contactId, account_type: 'vpa', vpa: { address: upi } },
    razorpayAuth
  );
  const fundAccountId = fundRes.data.id;

  // 3. Payout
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
  return payoutRes.data;
}
