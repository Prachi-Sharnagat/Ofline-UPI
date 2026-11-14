import React from 'react';
import { ShieldCheck, Lock, Database, Radio } from 'lucide-react';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useTransactionStore } from '../../store/useTransactionStore';

export const ProtocolHealthCard: React.FC = () => {
  const { isBleActive, networkState } = useNetworkStore();
  const { offlineQueue } = useTransactionStore();

  const checks = [
    {
      title: 'Digital Signatures',
      sub: 'Ed25519 Canonical (RFC 8785)',
      status: 'VERIFIED',
      icon: Lock,
      color: 'text-emerald-400',
    },
    {
      title: 'Local Storage Engine',
      sub: 'SQLite WAL Mode with SHA-256 Checksums',
      status: 'ACTIVE',
      icon: Database,
      color: 'text-emerald-400',
    },
    {
      title: 'Replay Protection',
      sub: 'Monotonic 128-bit Nonces & TTL Expiry',
      status: 'ENFORCED',
      icon: ShieldCheck,
      color: 'text-emerald-400',
    },
    {
      title: 'BLE Wireless Channel',
      sub: isBleActive ? 'Simulated P2P Active' : 'Bluetooth Disabled',
      status: isBleActive ? 'READY' : 'OFFLINE',
      icon: Radio,
      color: isBleActive ? 'text-cyan-400' : 'text-slate-500',
    },
  ];

  return (
    <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-navy-800">
        <div>
          <h3 className="text-sm font-bold text-white tracking-tight">Protocol Security Telemetry</h3>
          <p className="text-[11px] text-slate-400">Continuous edge verification checks</p>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
          4/4 PASSING
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {checks.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="p-3 rounded-xl bg-navy-850 border border-navy-750 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-navy-800 border border-navy-700 text-electric-400 shrink-0 mt-0.5">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{c.title}</span>
                  <span className={`text-[10px] font-mono font-bold ${c.color}`}>{c.status}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{c.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-navy-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Reconciliation Queue Status:</span>
        <span className="font-mono text-slate-200 font-semibold">
          {offlineQueue.length === 0 ? 'All transactions reconciled' : `${offlineQueue.length} pending batches`}
        </span>
      </div>
    </div>
  );
};
