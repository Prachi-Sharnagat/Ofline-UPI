import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownLeft, ChevronRight } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatPaise, formatDateTime, truncateIdentifier } from '../../utils/currency';
import { useTransactionStore } from '../../store/useTransactionStore';

export const RecentTransactionsCard: React.FC = () => {
  const { transactions } = useTransactionStore();
  const recent = transactions.slice(0, 5);

  return (
    <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-navy-800">
        <div>
          <h3 className="text-sm font-bold text-white tracking-tight">Recent P2P Activity</h3>
          <p className="text-[11px] text-slate-400">Locally logged cryptographic receipts</p>
        </div>
        <Link
          to="/transactions"
          className="text-xs text-electric-400 hover:text-electric-300 font-semibold flex items-center gap-1 transition"
        >
          <span>View All</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">
          No transactions recorded yet in offline storage.
        </div>
      ) : (
        <div className="divide-y divide-navy-800/80">
          {recent.map((tx) => {
            const isOutgoing = tx.type === 'SEND';
            const counterParty = isOutgoing ? tx.receiverUpiId : tx.senderUpiId;

            return (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isOutgoing ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {isOutgoing ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="font-semibold text-slate-200 truncate">{counterParty}</div>
                    <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                      <span>{formatDateTime(tx.timestamp)}</span>
                      <span>•</span>
                      <span>Seq #{tx.sequenceNumber}</span>
                      <span>•</span>
                      <span>{truncateIdentifier(tx.txId, 6, 4)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className={`font-mono font-bold ${isOutgoing ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {isOutgoing ? '-' : '+'}
                    {formatPaise(tx.amountPaise)}
                  </div>
                  <div className="mt-1">
                    <StatusBadge status={tx.status} size="sm" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
