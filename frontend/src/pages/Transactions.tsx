import React, { useState } from 'react';
import { Search, Filter, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useTransactionStore } from '../store/useTransactionStore';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatPaise, formatDateTime, truncateIdentifier } from '../utils/currency';

export const Transactions: React.FC = () => {
  const { transactions } = useTransactionStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'SEND' | 'RECEIVE'>('ALL');

  const filtered = transactions.filter((t) => {
    const matchesSearch =
      t.txId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.receiverUpiId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.senderUpiId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Offline Transaction Ledger</h2>
            <p className="text-xs text-slate-400">Cryptographically verifiable peer-to-peer receipts</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search TXN ID or UPI..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 w-48 sm:w-60"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-300 text-xs focus:outline-none focus:border-electric-500"
            >
              <option value="ALL">All Types</option>
              <option value="SEND">Debits (Sent)</option>
              <option value="RECEIVE">Credits (Received)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-navy-800 text-slate-400 text-[11px] font-semibold">
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Transaction ID</th>
                <th className="pb-3 font-medium">Counterparty</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Sequence</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800/80">
              {filtered.map((t) => {
                const isSend = t.type === 'SEND';
                return (
                  <tr key={t.id} className="hover:bg-navy-850/50 transition">
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isSend ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isSend ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownLeft className="w-3.5 h-3.5" />}
                        <span>{t.type}</span>
                      </span>
                    </td>
                    <td className="py-3 font-mono font-medium text-slate-300">
                      {truncateIdentifier(t.txId, 8, 4)}
                    </td>
                    <td className="py-3 font-mono text-slate-200">
                      {isSend ? t.receiverUpiId : t.senderUpiId}
                    </td>
                    <td className="py-3 font-mono font-bold text-white">
                      {formatPaise(t.amountPaise)}
                    </td>
                    <td className="py-3 font-mono text-slate-400">#{t.sequenceNumber}</td>
                    <td className="py-3">
                      <StatusBadge status={t.status} size="sm" />
                    </td>
                    <td className="py-3 text-slate-400">{formatDateTime(t.timestamp)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
