/**
 * Secure Offline UPI - Backend Server (Express + MongoDB)
 */

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const apiRoutes = require('./src/routes/api');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/offline_upi_ledger';

app.use(cors());
app.use(express.json());

// Mount API routes
app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'HEALTHY', timestamp: new Date().toISOString() });
});

// Connect to MongoDB & start listening
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB central ledger database.');
    app.listen(PORT, () => {
      console.log(`Backend server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.warn('MongoDB connection warning:', err.message);
    app.listen(PORT, () => {
      console.log(`Backend server running in standalone mode on http://localhost:${PORT}`);
    });
  });

module.exports = app;
