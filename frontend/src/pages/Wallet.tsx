import React, { useState } from 'react';
import { Wallet as WalletIcon, ArrowUpRight, ShieldCheck, History, AlertCircle } from 'lucide-react';
import { useWalletStore } from '../store/useWalletStore';
import { formatPaise, rupeesToPaise } from '../utils/currency';
import { MOCK_ALLOCATION_HISTORY } from '../mock/mockData';

export const Wallet: React.FC = () => {
  const { wallet, allocateOfflineFunds } = useWalletStore();
  const [allocateInput, setAllocateInput] = useState('1000');
  const [feedback, setFeedback] = useState<{ msg: string; success: boolean } | null>(null);

  const handleAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(allocateInput);
    const res = allocateOfflineFunds(paise);
    setFeedback({ msg: res.message, success: res.success });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Authoritative Online Balance</span>
          <div className="text-3xl font-extrabold text-white mt-1">{formatPaise(wallet.totalBalancePaise)}</div>
          <p className="text-[11px] text-slate-500 mt-1">Held in simulated bank core ledger</p>
        </div>

        <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Available Offline Balance</span>
          <div className="text-3xl font-extrabold text-electric-400 mt-1">{formatPaise(wallet.availableOfflineBalancePaise)}</div>
          <p className="text-[11px] text-slate-500 mt-1">Authorized for zero-connectivity P2P spending</p>
        </div>

        <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <span className="text-xs text-slate-400 font-medium">Cycle Cap Allocated</span>
          <div className="text-3xl font-extrabold text-cyan-400 mt-1">{formatPaise(wallet.allocatedOfflinePaise)}</div>
          <p className="text-[11px] text-slate-500 mt-1">Spent in cycle: {formatPaise(wallet.spentInCurrentCyclePaise)}</p>
        </div>
      </div>

      {/* Offline Allocation Controller */}
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-electric-500/10 border border-electric-500/20 text-electric-400 flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">Authorize Offline Spending Reserve</h3>
            <p className="text-xs text-slate-400">Lock bank funds into local cryptographically signed offline allowance</p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-4 p-3 rounded-xl text-xs flex items-center gap-2 border ${
              feedback.success
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedback.msg}</span>
          </div>
        )}

        <form onSubmit={handleAllocate} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-3 text-slate-400 text-xs font-bold font-mono">₹</span>
            <input
              type="number"
              min="1"
              max="25000"
              value={allocateInput}
              onChange={(e) => setAllocateInput(e.target.value)}
              placeholder="Enter amount in ₹"
              className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-100 text-xs font-mono focus:outline-none focus:border-electric-500"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-bold text-xs shadow-glow-sm transition"
          >
            Update Offline Limit
          </button>
        </form>
      </div>

      {/* Allocation History */}
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <h3 className="text-sm font-bold text-white mb-3">Offline Limit Authorization Log</h3>
        <div className="divide-y divide-navy-800 text-xs">
          {MOCK_ALLOCATION_HISTORY.map((h) => (
            <div key={h.id} className="py-3 flex justify-between items-center">
              <div>
                <span className="font-semibold text-slate-200">Cycle #{h.cycleSequence} Reserve</span>
                <div className="text-[11px] text-slate-400 mt-0.5">Allocated at: {new Date(h.allocatedAt).toLocaleDateString()}</div>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-electric-400">{formatPaise(h.amountPaise)}</span>
                <div className="text-[10px] text-emerald-400 font-semibold">{h.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
