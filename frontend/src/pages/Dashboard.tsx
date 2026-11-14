import React from 'react';
import { Wallet, ShieldCheck, Layers, ArrowUpRight } from 'lucide-react';
import { MetricCard } from '../components/dashboard/MetricCard';
import { QuickActions } from '../components/dashboard/QuickActions';
import { ActivityChart } from '../components/dashboard/ActivityChart';
import { RecentTransactionsCard } from '../components/dashboard/RecentTransactionsCard';
import { ProtocolHealthCard } from '../components/dashboard/ProtocolHealthCard';
import { formatPaise } from '../utils/currency';
import { useWalletStore } from '../store/useWalletStore';
import { useTransactionStore } from '../store/useTransactionStore';
import { useNetworkStore } from '../store/useNetworkStore';

export const Dashboard: React.FC = () => {
  const { wallet } = useWalletStore();
  const { offlineQueue } = useTransactionStore();
  const { networkState, isBleActive } = useNetworkStore();

  return (
    <div className="space-y-6">
      {/* 4 Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Balance */}
        <MetricCard
          title="Total Wallet Balance"
          value={formatPaise(wallet.totalBalancePaise)}
          subtitle="Authoritative bank ledger reserve"
          icon={Wallet}
          badge="ONLINE POOL"
          badgeType="info"
        />

        {/* Metric 2: Available Offline Balance */}
        <MetricCard
          title="Available Offline Balance"
          value={formatPaise(wallet.availableOfflineBalancePaise)}
          subtitle="Authorized for zero-internet P2P spending"
          icon={ShieldCheck}
          badge={networkState}
          badgeType={networkState === 'OFFLINE' ? 'warning' : 'success'}
        />

        {/* Metric 3: Offline Spending Limit & Cycle Progress */}
        <MetricCard
          title="Cycle Spending Limit"
          value={formatPaise(wallet.allocatedOfflinePaise)}
          subtitle={`Spent: ${formatPaise(wallet.spentInCurrentCyclePaise)}`}
          icon={ArrowUpRight}
          progress={{
            current: wallet.spentInCurrentCyclePaise,
            max: wallet.allocatedOfflinePaise,
            label: 'Limit Consumption',
          }}
        />

        {/* Metric 4: Offline Queue Status */}
        <MetricCard
          title="Pending Sync Queue"
          value={`${offlineQueue.length} Txns`}
          subtitle={
            offlineQueue.length === 0
              ? 'All offline receipts reconciled'
              : 'Awaiting internet reconnection'
          }
          icon={Layers}
          badge={offlineQueue.length > 0 ? 'NEEDS RECONCILE' : 'SETTLED'}
          badgeType={offlineQueue.length > 0 ? 'warning' : 'success'}
        />
      </div>

      {/* Quick Action Shortcuts */}
      <QuickActions />

      {/* Main Grid: Chart & Protocol Security */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ActivityChart />
        </div>
        <div className="lg:col-span-1">
          <ProtocolHealthCard />
        </div>
      </div>

      {/* Recent P2P Transactions Card */}
      <RecentTransactionsCard />
    </div>
  );
};
