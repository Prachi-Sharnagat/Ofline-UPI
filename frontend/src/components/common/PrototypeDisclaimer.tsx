import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const PrototypeDisclaimer: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-850 border border-navy-700 text-slate-400 text-xs">
        <ShieldAlert className="w-3.5 h-3.5 text-electric-400 shrink-0" />
        <span>Research prototype for demonstration. No real financial debit occurs.</span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-navy-850/80 border border-electric-900/50 text-slate-300 text-xs leading-relaxed shadow-sm">
      <div className="p-1 rounded bg-electric-500/10 border border-electric-500/20 text-electric-400 shrink-0 mt-0.5">
        <ShieldAlert className="w-4 h-4" />
      </div>
      <div>
        <span className="font-semibold text-slate-100">Prototype Disclaimer: </span>
        Secure Offline UPI is an educational prototype exploring zero-connectivity P2P payment fault tolerance.
        All balances, cryptographic proofs, and transactions reflect simulated demonstration state.
      </div>
    </div>
  );
};
