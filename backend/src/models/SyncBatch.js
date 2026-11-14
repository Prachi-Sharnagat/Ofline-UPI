const mongoose = require('mongoose');

const SyncBatchSchema = new mongoose.Schema({
  batchId: {
    type: String,
    required: true,
    unique: true
  },
  deviceId: {
    type: String,
    required: true
  },
  upiId: {
    type: String,
    required: true
  },
  transactionCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['RECEIVED', 'RECONCILED', 'FLAGGED_DISPUTE'],
    default: 'RECEIVED'
  },
  batchSignature: {
    type: String
  },
  syncedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('SyncBatch', SyncBatchSchema);
