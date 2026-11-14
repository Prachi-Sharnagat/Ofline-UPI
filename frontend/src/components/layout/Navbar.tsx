import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Wifi,
  WifiOff,
  RefreshCw,
  Bell,
  ChevronDown,
  User,
  Radio,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useTransactionStore } from '../../store/useTransactionStore';
import { useAuthStore } from '../../store/authStore';

interface NavbarProps {
  onToggleSidebar: () => void;
}

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of offline reserves and peer activity' },
  '/wallet': { title: 'My Wallet', subtitle: 'Manage online balance and offline spending limits' },
  '/send': { title: 'Send Money', subtitle: 'P2P Bluetooth Low Energy cryptographically signed transfer' },
  '/receive': { title: 'Receive Money', subtitle: 'Advertise device and accept incoming payments' },
  '/nearby-devices': { title: 'Nearby Devices', subtitle: 'Bluetooth Low Energy discovery and channel pairing' },
  '/transactions': { title: 'Transactions', subtitle: 'Immutable transaction ledger and verification statuses' },
  '/offline-queue': { title: 'Offline Queue', subtitle: 'Batches pending central banking reconciliation' },
  '/security': { title: 'Security Center', subtitle: 'Cryptographic integrity and threat vector monitors' },
  '/settings': { title: 'Settings', subtitle: 'Device authorization, preferences and profile' },
};

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { networkState, toggleNetwork, isBleActive, toggleBle, triggerSync, isSyncing } = useNetworkStore();
  const { offlineQueue, syncOfflineQueue } = useTransactionStore();
  const { user, logout } = useAuthStore();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);

  const currentUser = user || {
    fullName: 'Prachi Sharnagat',
    upiId: 'prachi@okaxis',
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const currentMeta = PAGE_TITLES[location.pathname] || {
    title: 'Secure Offline UPI',
    subtitle: 'Zero-connectivity digital payments',
  };

  const handleSyncClick = async () => {
    if (isSyncing) return;
    await triggerSync();
    await syncOfflineQueue();
  };

  return (
    <header className="h-16 bg-navy-900/90 backdrop-blur-md border-b border-navy-700/80 sticky top-0 z-30 px-4 lg:px-8 flex items-center justify-between">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-navy-850 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base font-bold text-white tracking-tight">{currentMeta.title}</h1>
          <p className="text-[11px] text-slate-400 hidden sm:block">{currentMeta.subtitle}</p>
        </div>
      </div>

      {/* Right Controls: Connectivity, Sync, Notifications & Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* BLE Mode Badge */}
        <button
          onClick={toggleBle}
          title="Click to toggle Bluetooth Low Energy state"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
            isBleActive
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400 hover:bg-emerald-900/40'
              : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400'
          }`}
        >
          <Radio className={`w-3.5 h-3.5 ${isBleActive ? 'animate-pulse' : ''}`} />
          <span className="hidden md:inline">BLE:</span>
          <span>{isBleActive ? 'ON' : 'OFF'}</span>
        </button>

        {/* Network Toggle Button (Interactive Simulation) */}
        <button
          onClick={toggleNetwork}
          title="Simulate toggling internet connectivity"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            networkState === 'ONLINE'
              ? 'bg-blue-950/40 border-blue-800/60 text-blue-400 hover:bg-blue-900/40'
              : 'bg-amber-950/40 border-amber-800/60 text-amber-400 hover:bg-amber-900/40'
          }`}
        >
          {networkState === 'ONLINE' ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span>{networkState}</span>
        </button>

        {/* Sync Trigger Button */}
        <button
          onClick={handleSyncClick}
          disabled={isSyncing}
          title="Reconcile offline queue with Central Bank Ledger"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
            offlineQueue.length > 0
              ? 'bg-electric-500/15 border-electric-500/30 text-electric-300 hover:bg-electric-500/25'
              : 'bg-navy-850 border-navy-700 text-slate-400 hover:text-slate-200'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-electric-400' : ''}`} />
          <span className="hidden sm:inline">Sync</span>
          {offlineQueue.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-electric-500 text-white text-[10px] font-bold font-mono">
              {offlineQueue.length}
            </span>
          )}
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotificationMenu(!showNotificationMenu)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-850 relative transition"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-electric-500" />
          </button>

          {showNotificationMenu && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-navy-850 border border-navy-700 shadow-xl p-3 text-xs z-50">
              <div className="font-semibold text-slate-200 pb-2 border-b border-navy-700 flex justify-between items-center">
                <span>Recent System Alerts</span>
                <span className="text-[10px] text-electric-400">Prototype</span>
              </div>
              <div className="divide-y divide-navy-700/60 mt-1">
                <div className="py-2">
                  <div className="text-slate-200 font-medium">Single-Use Nonce Verified</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">Transaction replay check completed successfully.</div>
                </div>
                <div className="py-2">
                  <div className="text-slate-200 font-medium">Offline Queue Ready</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">{offlineQueue.length} transactions pending central bank sync.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-navy-850 border border-transparent hover:border-navy-700 transition"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-electric-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              {currentUser.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div className="text-left hidden md:block">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                <span>{currentUser.fullName}</span>
                <CheckCircle2 className="w-3 h-3 text-electric-400 fill-electric-500/20" />
              </div>
              <div className="text-[10px] font-mono text-slate-400 truncate max-w-[110px]">
                {currentUser.upiId}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-navy-850 border border-navy-700 shadow-xl p-2 text-xs z-50">
              <div className="p-2 border-b border-navy-700">
                <div className="font-semibold text-slate-200">{currentUser.fullName}</div>
                <div className="text-[10px] text-slate-400 font-mono">{currentUser.upiId}</div>
                <div className="text-[10px] text-emerald-400 font-medium mt-1">Keystore Authorized</div>
              </div>
              <div className="py-1">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/settings');
                  }}
                  className="w-full text-left px-2 py-1.5 rounded hover:bg-navy-800 text-slate-300 flex items-center gap-2"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Account & Keys</span>
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    handleLogout();
                  }}
                  className="w-full text-left px-2 py-1.5 rounded hover:bg-rose-950/40 text-rose-400 flex items-center gap-2 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
