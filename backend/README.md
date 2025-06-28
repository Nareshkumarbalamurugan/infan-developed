# INFAN Demo Backend

Node.js Express backend for INFAN Demo with Razorpay & RazorpayX integration. Deployable on Firebase Functions or Vercel Serverless with minimal changes.

## Features

- Viewer payment flow (Razorpay order, webhook, wallet update, admin cut)
- Creator payout flow (RazorpayX contact, fund account, payout)
- Wallet logic (MongoDB or Firebase Firestore)
- RazorpayX payout automation script
- Razorpay webhook listener sample
- Secure API keys in `.env`

## Quick Start

1. Copy `.env.example` to `.env` and fill in secrets.
2. `npm install`
3. `npm run dev`

## API Endpoints

### Payment

- `POST /api/payment/order` — Create Razorpay order

### Webhook

- `POST /api/webhook/razorpay` — Razorpay webhook listener (set in Razorpay dashboard)

### Payout

- `POST /api/payout/submit-upi` — Submit UPI, get contact/fund account
- `POST /api/payout/withdraw` — Withdraw payout to UPI

## RazorpayX Payout Automation

See `src/utils/razorpayx_payout.js` for a script to automate payouts.

## Wallet Logic

See `src/utils/wallet.js` for wallet update, get, and deduct logic.

## Deploy

- For Firebase Functions: wrap Express app with `functions.https.onRequest(app)`
- For Vercel: export as default handler

---

**Note:**

- Replace `account_number` in payout with your RazorpayX virtual account.
- Webhook secret must match Razorpay dashboard setting.
