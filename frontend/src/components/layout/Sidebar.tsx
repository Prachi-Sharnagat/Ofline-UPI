import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Send,
  QrCode,
  Radio,
  ArrowLeftRight,
  Layers,
  ShieldCheck,
  Settings,
  Shield,
  X,
  Cpu,
} from 'lucide-react';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useTransactionStore } from '../../store/useTransactionStore';
import { truncateIdentifier } from '../../utils/currency';
import { MOCK_USER } from '../../mock/mockData';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { networkState, isBleActive } = useNetworkStore();
  const { offlineQueue } = useTransactionStore();

  const navItems: NavItem[] = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Wallet', path: '/wallet', icon: Wallet },
    { name: 'Send Money', path: '/send', icon: Send },
    { name: 'Receive Money', path: '/receive', icon: QrCode },
    { name: 'Nearby Devices', path: '/nearby-devices', icon: Radio },
    { name: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
    { name: 'Offline Queue', path: '/offline-queue', icon: Layers, badge: offlineQueue.length },
    { name: 'Security Center', path: '/security', icon: ShieldCheck },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-navy-900 border-r border-navy-700/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-navy-700/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-electric-600 to-electric-400 flex items-center justify-center text-white shadow-glow-sm">
              <Shield className="w-5 h-5 fill-white/20" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm text-white tracking-tight">Offline UPI</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-electric-500/10 text-electric-400 border border-electric-500/30 font-semibold">
                  PROTOTYPE
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">P2P Cryptographic System</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-electric-500/15 text-electric-400 border border-electric-500/30 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-navy-850'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Device & Keystore Status Card */}
        <div className="p-4 border-t border-navy-700/80 bg-navy-950/40">
          <div className="p-3 rounded-xl bg-navy-850 border border-navy-700/60 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-electric-400" />
                <span>Device Keystore</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Ed25519 Ready" />
            </div>
            <div className="font-mono text-[10px] text-slate-300 truncate">
              {MOCK_USER.deviceId}
            </div>
            <div className="font-mono text-[10px] text-slate-500 truncate mt-0.5">
              Key: {truncateIdentifier(MOCK_USER.publicKey, 8, 6)}
            </div>

            <div className="mt-2.5 pt-2 border-t border-navy-700/50 flex items-center justify-between text-[10px]">
              <span className="text-slate-400">BLE Protocol</span>
              <span className={`font-semibold ${isBleActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                {isBleActive ? 'ACTIVE' : 'DISABLED'}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
