import { create } from 'zustand';
import { NetworkState } from '../types';

interface NetworkStore {
  networkState: NetworkState;
  isBleActive: boolean;
  isSimulatedBle: boolean;
  isSyncing: boolean;
  lastSyncTimestamp: string | null;
  toggleNetwork: () => void;
  toggleBle: () => void;
  triggerSync: () => Promise<void>;
}

export const useNetworkStore = create<NetworkStore>((set, get) => ({
  networkState: 'OFFLINE', // Start in offline demonstration mode
  isBleActive: true,
  isSimulatedBle: true,
  isSyncing: false,
  lastSyncTimestamp: new Date(Date.now() - 3600000 * 2).toISOString(),

  toggleNetwork: () => {
    set((state) => ({
      networkState: state.networkState === 'ONLINE' ? 'OFFLINE' : 'ONLINE',
    }));
  },

  toggleBle: () => {
    set((state) => ({
      isBleActive: !state.isBleActive,
    }));
  },

  triggerSync: async () => {
    const { networkState } = get();
    if (networkState === 'OFFLINE') {
      // Temporarily simulate reconnect for sync
      set({ networkState: 'SYNCING', isSyncing: true });
    } else {
      set({ networkState: 'SYNCING', isSyncing: true });
    }

    // Simulate server round-trip reconciliation
    await new Promise((res) => setTimeout(res, 1800));

    set({
      networkState: 'ONLINE',
      isSyncing: false,
      lastSyncTimestamp: new Date().toISOString(),
    });
  },
}));
