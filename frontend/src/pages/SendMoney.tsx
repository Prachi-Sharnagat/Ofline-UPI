import React, { useState } from 'react';
import { Send, Radio, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useWalletStore } from '../store/useWalletStore';
import { useTransactionStore } from '../store/useTransactionStore';
import { useDeviceStore } from '../store/useDeviceStore';
import { formatPaise, rupeesToPaise } from '../utils/currency';
import { Transaction } from '../types';

export const SendMoney: React.FC = () => {
  const { wallet, deductOfflineFunds } = useWalletStore();
  const { addTransaction } = useTransactionStore();
  const { connectedDevice } = useDeviceStore();

  const [recipient, setRecipient] = useState(connectedDevice?.upiId || 'sharma.groceries@okhdfc');
  const [amountRupees, setAmountRupees] = useState('250');
  const [description, setDescription] = useState('Grocery groceries');
  const [statusMsg, setStatusMsg] = useState<{ text: string; success: boolean } | null>(null);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = rupeesToPaise(amountRupees);

    if (amountPaise <= 0) {
      setStatusMsg({ text: 'Please enter a valid amount.', success: false });
      return;
    }

    const deduction = deductOfflineFunds(amountPaise);
    if (!deduction.success) {
      setStatusMsg({ text: deduction.message, success: false });
      return;
    }

    // Generate local transaction
    const newTx: Transaction = {
      id: `tx-${Date.now().toString().slice(-4)}`,
      txId: `TXN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      type: 'SEND',
      amountPaise,
      senderUpiId: 'prachi@okaxis',
      receiverUpiId: recipient,
      senderDeviceId: 'DEV-PIXEL-8A-90F',
      receiverDeviceId: connectedDevice?.id || 'DEV-PEER-UNKNOWN',
      status: 'ACCEPTED', // P2P accepted locally, pending sync
      medium: 'BLUETOOTH_LE',
      sequenceNumber: 15,
      nonce: Math.random().toString(16).substring(2, 18),
      prevTxHash: 'd3f281e01928bc3210459a8820cfb89012aef912048592019384729103847192',
      idempotencyKey: `IDEM-prachi@okaxis-15-${Date.now()}`,
      timestamp: new Date().toISOString(),
      description,
    };

    addTransaction(newTx);
    setStatusMsg({
      text: `Offline Payment of ${formatPaise(amountPaise)} signed with Ed25519 & transferred via BLE!`,
      success: true,
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-electric-500/10 border border-electric-500/20 text-electric-400 flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Offline Peer-to-Peer Transfer</h2>
            <p className="text-xs text-slate-400">Transfers money across nearby devices via BLE using Ed25519 signatures</p>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
              statusMsg.success
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}
          >
            {statusMsg.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Recipient UPI ID or Paired Device</label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-electric-500"
            />
            {connectedDevice && (
              <span className="text-[11px] text-cyan-400 mt-1 block">
                Paired over BLE: {connectedDevice.name} ({connectedDevice.distanceApprox})
              </span>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-medium text-slate-300">Amount (INR)</label>
              <span className="text-[11px] text-slate-400">
                Available Offline: <span className="text-electric-400 font-semibold">{formatPaise(wallet.availableOfflineBalancePaise)}</span>
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 text-sm font-bold font-mono">₹</span>
              <input
                type="number"
                min="1"
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-white font-mono text-sm font-bold focus:outline-none focus:border-electric-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-navy-850 border border-navy-750 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Security Protocol:</span>
              <span className="text-slate-200 font-mono">Ed25519 Canonical Signed</span>
            </div>
            <div className="flex justify-between">
              <span>Transport Channel:</span>
              <span className="text-slate-200 font-mono">Simulated Bluetooth Low Energy</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-glow-sm transition"
          >
            <Lock className="w-4 h-4" />
            <span>Sign & Authorize Offline Transfer</span>
          </button>
        </form>
      </div>
    </div>
  );
};
