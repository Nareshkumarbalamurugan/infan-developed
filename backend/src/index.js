import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import bodyParser from 'body-parser';
import paymentRoutes from './routes/payment.js';
import payoutRoutes from './routes/payout.js';
import webhookRoutes from './routes/webhook.js';
import { connectFirebase } from './lib/db.js';
import path from 'path';
import { fileURLToPath } from 'url';


// Load env vars
dotenv.config();


const app = express();
app.use(cors());
app.use(bodyParser.json());

// For ES modules __dirname workaround
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from React build
app.use(express.static(path.join(__dirname, '../public')));


// Only Firebase
connectFirebase();


app.get('/', (req, res) => {
  res.send('INFAN Demo Backend Running');
});


app.use('/api/payment', paymentRoutes);
app.use('/api/payout', payoutRoutes);
app.use('/api/webhook', webhookRoutes);

// Fallback: serve index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
