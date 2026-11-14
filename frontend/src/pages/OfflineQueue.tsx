import React from 'react';
import { Layers, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useTransactionStore } from '../store/useTransactionStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { formatPaise, formatDateTime } from '../utils/currency';

export const OfflineQueue: React.FC = () => {
  const { offlineQueue, syncOfflineQueue } = useTransactionStore();
  const { triggerSync, isSyncing, networkState } = useNetworkStore();

  const handleSync = async () => {
    if (isSyncing) return;
    await triggerSync();
    await syncOfflineQueue();
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Offline Reconciliation Queue</h2>
            <p className="text-xs text-slate-400">Transactions stored locally waiting for central clearinghouse sync</p>
          </div>

          <button
            onClick={handleSync}
            disabled={isSyncing || offlineQueue.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 disabled:opacity-50 text-white font-bold text-xs shadow-glow-sm transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Synchronizing...' : `Reconcile Batches (${offlineQueue.length})`}</span>
          </button>
        </div>

        {offlineQueue.length === 0 ? (
          <div className="p-8 rounded-xl bg-navy-850/50 border border-navy-800 text-center text-xs text-slate-400 flex flex-col items-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
            <span className="font-semibold text-slate-200">Offline Queue Is Empty</span>
            <p className="mt-1 text-slate-500 max-w-sm">All peer-to-peer offline payments have been fully reconciled and settled with the central banking ledger.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {offlineQueue.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-navy-850 border border-navy-750 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-200 flex items-center gap-2">
                    <span>{item.transaction.txId}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      PENDING RECONCILIATION
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1">
                    To: {item.transaction.receiverUpiId} • Queued at: {formatDateTime(item.queuedAt)} • Retry: {item.retryCount}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-bold font-mono text-white">
                    {formatPaise(item.transaction.amountPaise)}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">Seq #{item.transaction.sequenceNumber}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
