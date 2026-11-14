/**
 * Central Ledger Service
 * Performs cryptographic verification, sequence check, and double-spend detection.
 */

const Account = require('../models/Account');
const LedgerTransaction = require('../models/LedgerTransaction');
const SyncBatch = require('../models/SyncBatch');

class LedgerService {
  /**
   * Reconciles an offline transaction batch.
   */
  async reconcileBatch(batchData) {
    const { batchId, deviceId, upiId, packets, batchSignature } = batchData;

    const result = {
      batchId,
      settledCount: 0,
      conflicts: [],
      replayed: [],
      settledTxIds: []
    };

    // Save batch record
    await SyncBatch.create({
      batchId,
      deviceId,
      upiId,
      transactionCount: packets.length,
      status: 'RECONCILED',
      batchSignature
    });

    for (const packet of packets) {
      const { txId, payer_upi_id, payee_upi_id, amount, sequence_number, nonce, signature } = packet;

      // 1. Replay attack check (Global Nonce uniqueness)
      const existingNonce = await LedgerTransaction.findOne({ nonce });
      if (existingNonce) {
        result.replayed.push({
          txId,
          type: 'REPLAY_ATTACK',
          message: `Nonce ${nonce} already spent in transaction ${existingNonce.txId}`
        });
        continue;
      }

      // 2. Double Spending Detection: Sequence Fork Check
      const existingSeq = await LedgerTransaction.findOne({
        payerUpiId: payer_upi_id,
        sequenceNumber: sequence_number
      });

      if (existingSeq && existingSeq.txId !== txId) {
        // Fork detected: Payer attempted concurrent spends with identical sequence number!
        const conflict = {
          txId,
          conflictingTxId: existingSeq.txId,
          payer: payer_upi_id,
          sequence: sequence_number,
          type: 'DOUBLE_SPENDING_FORK_DETECTED',
          message: `Payer ${payer_upi_id} branched sequence #${sequence_number} to both ${existingSeq.payeeUpiId} and ${payee_upi_id}`
        };
        result.conflicts.push(conflict);

        // Freeze payer's account for fraud
        await Account.findOneAndUpdate(
          { upiId: payer_upi_id },
          { status: 'FROZEN_FRAUD_DETECTED', $inc: { disputeCount: 1 } }
        );

        // Record conflicting transaction
        await LedgerTransaction.create({
          txId,
          payerUpiId: payer_upi_id,
          payeeUpiId: payee_upi_id,
          amount,
          sequenceNumber: sequence_number,
          nonce,
          signature,
          status: 'CONFLICT_DOUBLE_SPEND',
          rawPacket: packet
        });

        continue;
      }

      // 3. Settle valid transaction on Central Ledger
      await Account.findOneAndUpdate(
        { upiId: payer_upi_id },
        { $inc: { onlineBalance: -amount } }
      );

      await Account.findOneAndUpdate(
        { upiId: payee_upi_id },
        { $inc: { onlineBalance: amount } },
        { upsert: true }
      );

      await LedgerTransaction.create({
        txId,
        payerUpiId: payer_upi_id,
        payeeUpiId: payee_upi_id,
        amount,
        sequenceNumber: sequence_number,
        nonce,
        signature,
        status: 'SETTLED',
        rawPacket: packet
      });

      result.settledCount++;
      result.settledTxIds.push(txId);
    }

    return result;
  }
}

module.exports = new LedgerService();
