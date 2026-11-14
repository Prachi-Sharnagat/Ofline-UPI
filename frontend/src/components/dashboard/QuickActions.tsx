import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, QrCode, Radio, RefreshCw } from 'lucide-react';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useTransactionStore } from '../../store/useTransactionStore';

export const QuickActions: React.FC = () => {
  const navigate = useNavigate();
  const { triggerSync, isSyncing } = useNetworkStore();
  const { syncOfflineQueue, offlineQueue } = useTransactionStore();

  const handleSync = async () => {
    if (isSyncing) return;
    await triggerSync();
    await syncOfflineQueue();
  };

  const actions = [
    {
      label: 'Send Offline',
      sub: 'P2P BLE Transfer',
      icon: Send,
      color: 'from-blue-600 to-electric-500',
      textColor: 'text-white',
      onClick: () => navigate('/send'),
    },
    {
      label: 'Receive',
      sub: 'QR & BLE Beacon',
      icon: QrCode,
      color: 'from-emerald-600 to-teal-500',
      textColor: 'text-white',
      onClick: () => navigate('/receive'),
    },
    {
      label: 'Scan Devices',
      sub: 'Discover Peers',
      icon: Radio,
      color: 'from-purple-600 to-indigo-500',
      textColor: 'text-white',
      onClick: () => navigate('/nearby-devices'),
    },
    {
      label: isSyncing ? 'Syncing...' : 'Sync Queue',
      sub: `${offlineQueue.length} pending txns`,
      icon: RefreshCw,
      color: 'from-slate-800 to-navy-800',
      textColor: 'text-slate-200',
      iconClass: isSyncing ? 'animate-spin text-electric-400' : 'text-slate-300',
      onClick: handleSync,
      disabled: isSyncing,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {actions.map((act, i) => {
        const Icon = act.icon;
        return (
          <button
            key={i}
            onClick={act.onClick}
            disabled={act.disabled}
            className="p-4 rounded-xl bg-navy-900 border border-navy-700/80 hover:border-navy-600 text-left transition-all hover:-translate-y-0.5 group shadow-sm flex flex-col justify-between"
          >
            <div
              className={`w-9 h-9 rounded-lg bg-gradient-to-tr ${act.color} flex items-center justify-center text-white mb-3 shadow-sm group-hover:scale-105 transition-transform`}
            >
              <Icon className={`w-4 h-4 ${act.iconClass || ''}`} />
            </div>
            <div>
              <div className="text-xs font-bold text-white tracking-tight">{act.label}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{act.sub}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
