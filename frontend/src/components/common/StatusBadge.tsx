import React from 'react';
import { TransactionStatus } from '../../types';

interface StatusBadgeProps {
  status: TransactionStatus;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<
  TransactionStatus,
  { label: string; bg: string; text: string; border: string; dot: string; tooltip: string }
> = {
  CREATED: {
    label: 'Created',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    border: 'border-slate-700',
    dot: 'bg-slate-400',
    tooltip: 'Constructed in local memory; unsigned.',
  },
  SIGNED: {
    label: 'Signed',
    bg: 'bg-cyan-950/40',
    text: 'text-cyan-400',
    border: 'border-cyan-800/60',
    dot: 'bg-cyan-400',
    tooltip: 'Digitally signed with local Ed25519 private key.',
  },
  SENT: {
    label: 'Sent (BLE)',
    bg: 'bg-indigo-950/40',
    text: 'text-indigo-400',
    border: 'border-indigo-800/60',
    dot: 'bg-indigo-400',
    tooltip: 'Transmitted over wireless BLE airwaves.',
  },
  RECEIVED: {
    label: 'Received',
    bg: 'bg-blue-950/40',
    text: 'text-blue-400',
    border: 'border-blue-800/60',
    dot: 'bg-blue-400',
    tooltip: 'Raw frame received by peer; verification pending.',
  },
  VERIFIED: {
    label: 'Verified',
    bg: 'bg-teal-950/40',
    text: 'text-teal-400',
    border: 'border-teal-800/60',
    dot: 'bg-teal-400',
    tooltip: 'Digital signature & canonical digest validated.',
  },
  PENDING_SYNC: {
    label: 'Pending Sync',
    bg: 'bg-amber-950/40',
    text: 'text-amber-400',
    border: 'border-amber-800/60',
    dot: 'bg-amber-400',
    tooltip: 'Committed to offline WAL ledger; awaiting server sync.',
  },
  ACCEPTED: {
    label: 'Accepted (Offline)',
    bg: 'bg-emerald-950/40',
    text: 'text-emerald-400',
    border: 'border-emerald-800/60',
    dot: 'bg-emerald-400',
    tooltip: 'Funds approved and credited offline; pending bank settlement.',
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'bg-rose-950/40',
    text: 'text-rose-400',
    border: 'border-rose-800/60',
    dot: 'bg-rose-400',
    tooltip: 'Declined due to limit, replay, or signature failure.',
  },
  SETTLED: {
    label: 'Settled (Bank)',
    bg: 'bg-electric-950/40',
    text: 'text-electric-400',
    border: 'border-electric-700/60',
    dot: 'bg-electric-400',
    tooltip: 'Reconciled & cleared by Central Banking Ledger.',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.CREATED;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      title={config.tooltip}
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      <span>{config.label}</span>
    </span>
  );
};
