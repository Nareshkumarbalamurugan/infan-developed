import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import bodyParser from 'body-parser';
import paymentRoutes from './routes/payment.js';
import payoutRoutes from './routes/payout.js';
import webhookRoutes from './routes/webhook.js';
import adminRoutes from './routes/admin.js';
import { connectFirebase, db } from './lib/db.js';
import path from 'path';
import { fileURLToPath } from 'url';


// Load env vars
dotenv.config();


const app = express();
app.use(cors());

// For ES modules __dirname workaround
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Only Firebase
connectFirebase();

// Webhook route needs raw body for signature verification
app.use('/api/webhook', webhookRoutes);

// JSON body parser for all other routes
app.use(bodyParser.json());

// API routes (these now have req.body parsed)
app.use('/api/payment', paymentRoutes);
app.use('/api/payout', payoutRoutes);
app.use('/api/admin', adminRoutes);

// Serve static files from React build (AFTER API routes)
app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
  res.send('INFAN Demo Backend Running');
});

// Fallback: serve index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

// Add public endpoint for withdrawal requests
app.post('/api/withdraw', async (req, res) => {
  try {
    const { creator, amount, upi } = req.body;
    if (!creator || !amount || !upi) return res.status(400).json({ error: 'Missing creator, amount, or upi' });
    await db.collection('withdrawals').add({
      creator,
      amount,
      upi,
      status: 'pending',
      createdAt: new Date(),
    });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
