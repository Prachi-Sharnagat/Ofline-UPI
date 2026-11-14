import { create } from 'zustand';
import { Transaction, OfflineQueueItem, TransactionStatus } from '../types';
import { MOCK_TRANSACTIONS, MOCK_OFFLINE_QUEUE } from '../mock/mockData';

interface TransactionStore {
  transactions: Transaction[];
  offlineQueue: OfflineQueueItem[];
  addTransaction: (tx: Transaction) => void;
  updateStatus: (id: string, status: TransactionStatus) => void;
  syncOfflineQueue: () => Promise<{ syncedCount: number }>;
}

export const useTransactionStore = create<TransactionStore>((set, get) => ({
  transactions: [...MOCK_TRANSACTIONS],
  offlineQueue: [...MOCK_OFFLINE_QUEUE],

  addTransaction: (tx: Transaction) => {
    set((state) => ({
      transactions: [tx, ...state.transactions],
      offlineQueue:
        tx.status !== 'SETTLED'
          ? [
              {
                id: `Q-${Date.now().toString().slice(-4)}`,
                transaction: tx,
                queuedAt: new Date().toISOString(),
                retryCount: 0,
                syncStatus: 'QUEUED',
                conflictFlag: 'NONE',
              },
              ...state.offlineQueue,
            ]
          : state.offlineQueue,
    }));
  },

  updateStatus: (id: string, status: TransactionStatus) => {
    set((state) => ({
      transactions: state.transactions.map((tx) =>
        tx.id === id ? { ...tx, status, settledAt: status === 'SETTLED' ? new Date().toISOString() : tx.settledAt } : tx
      ),
    }));
  },

  syncOfflineQueue: async () => {
    const { offlineQueue, transactions } = get();
    if (offlineQueue.length === 0) return { syncedCount: 0 };

    // Simulate batch sync process
    await new Promise((res) => setTimeout(res, 1500));

    // Update all queued transactions to SETTLED
    const settledIds = new Set(offlineQueue.map((q) => q.transaction.id));

    set({
      transactions: transactions.map((tx) =>
        settledIds.has(tx.id)
          ? { ...tx, status: 'SETTLED', settledAt: new Date().toISOString() }
          : tx
      ),
      offlineQueue: [],
    });

    return { syncedCount: offlineQueue.length };
  },
}));
