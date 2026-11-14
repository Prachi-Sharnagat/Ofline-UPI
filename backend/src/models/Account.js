const mongoose = require('mongoose');

const AccountSchema = new mongoose.Schema({
  upiId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  publicKey: {
    type: String,
    required: true
  },
  onlineBalance: {
    type: Number,
    required: true,
    default: 1000.0
  },
  allocatedOfflineCredit: {
    type: Number,
    default: 0.0
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'SUSPENDED', 'FROZEN_FRAUD_DETECTED'],
    default: 'ACTIVE'
  },
  disputeCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Account', AccountSchema);
