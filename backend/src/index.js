import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import bodyParser from 'body-parser';
import paymentRoutes from './routes/payment.js';
import payoutRoutes from './routes/payout.js';
import webhookRoutes from './routes/webhook.js';
import { connectFirebase } from './lib/db.js';

// Load env vars
dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Only Firebase
connectFirebase();

app.get('/', (req, res) => {
  res.send('INFAN Demo Backend Running');
});

app.use('/api/payment', paymentRoutes);
app.use('/api/payout', payoutRoutes);
app.use('/api/webhook', webhookRoutes);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
