const mongoose = require('mongoose');

const LedgerTransactionSchema = new mongoose.Schema({
  txId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  payerUpiId: {
    type: String,
    required: true,
    index: true
  },
  payeeUpiId: {
    type: String,
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true
  },
  sequenceNumber: {
    type: Number,
    required: true
  },
  nonce: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  signature: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['SETTLED', 'CONFLICT_DOUBLE_SPEND', 'REPLAY_REJECTED', 'PENDING_AUDIT'],
    default: 'SETTLED'
  },
  rawPacket: {
    type: Object,
    required: true
  },
  syncedAt: {
    type: Date,
    default: Date.now
  }
});

// Composite index for fast concurrent double-spend detection
LedgerTransactionSchema.index({ payerUpiId: 1, sequenceNumber: 1 });

module.exports = mongoose.model('LedgerTransaction', LedgerTransactionSchema);
