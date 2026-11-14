import React from 'react';
import { ShieldCheck, Lock, AlertTriangle, Key, Cpu, Database } from 'lucide-react';
import { MOCK_SECURITY_EVENTS, MOCK_USER } from '../mock/mockData';
import { formatDateTime } from '../utils/currency';

export const SecurityCenter: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <div className="flex items-center gap-2 mb-2 text-xs text-slate-400">
            <Lock className="w-4 h-4 text-emerald-400" />
            <span>Digital Cryptography</span>
          </div>
          <div className="text-xl font-bold text-white">Ed25519 Curve</div>
          <p className="text-[11px] text-slate-400 mt-1">Single-use nonces + Canonical SHA-256</p>
        </div>

        <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <div className="flex items-center gap-2 mb-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Double-Spending Guard</span>
          </div>
          <div className="text-xl font-bold text-white">Sequence Hash-Chain</div>
          <p className="text-[11px] text-slate-400 mt-1">Fork & sequence divergence detection</p>
        </div>

        <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
          <div className="flex items-center gap-2 mb-2 text-xs text-slate-400">
            <Database className="w-4 h-4 text-purple-400" />
            <span>Write-Ahead Logging</span>
          </div>
          <div className="text-xl font-bold text-white">SQLite WAL + Checksums</div>
          <p className="text-[11px] text-slate-400 mt-1">Zero silent corruption on abrupt power loss</p>
        </div>
      </div>

      {/* Security Event History */}
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <h3 className="text-sm font-bold text-white mb-4">Security Monitor Event Log</h3>
        <div className="space-y-3">
          {MOCK_SECURITY_EVENTS.map((ev) => (
            <div key={ev.id} className="p-4 rounded-xl bg-navy-850 border border-navy-750 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200">{ev.title}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-navy-800 text-emerald-400 border border-navy-700">
                  {ev.status}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] mt-1">{ev.description}</p>
              <span className="text-[10px] text-slate-500 font-mono mt-2 block">{formatDateTime(ev.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
