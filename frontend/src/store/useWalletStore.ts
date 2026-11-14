import { create } from 'zustand';
import { WalletState } from '../types';
import { MOCK_WALLET } from '../mock/mockData';

interface WalletStore {
  wallet: WalletState;
  isAllocating: boolean;
  allocateOfflineFunds: (amountPaise: number) => { success: boolean; message: string };
  deductOfflineFunds: (amountPaise: number) => { success: boolean; message: string };
  creditOfflineFunds: (amountPaise: number) => void;
  resetCycleSpent: () => void;
}

export const useWalletStore = create<WalletStore>((set, get) => ({
  wallet: { ...MOCK_WALLET },
  isAllocating: false,

  allocateOfflineFunds: (amountPaise: number) => {
    const { wallet } = get();
    const safeAmount = Math.round(amountPaise);

    if (safeAmount <= 0) {
      return { success: false, message: 'Allocation amount must be greater than zero.' };
    }

    if (safeAmount > wallet.totalBalancePaise) {
      return { success: false, message: 'Allocation cannot exceed available online bank balance.' };
    }

    set((state) => ({
      wallet: {
        ...state.wallet,
        availableOfflineBalancePaise: safeAmount,
        allocatedOfflinePaise: safeAmount,
        spentInCurrentCyclePaise: 0,
        lastSyncedAt: new Date().toISOString(),
      },
    }));

    return { success: true, message: `Successfully authorized offline limit of ₹${(safeAmount / 100).toFixed(2)}.` };
  },

  deductOfflineFunds: (amountPaise: number) => {
    const { wallet } = get();
    const safeAmount = Math.round(amountPaise);

    if (safeAmount > wallet.availableOfflineBalancePaise) {
      return { success: false, message: 'Insufficient available offline balance.' };
    }

    if (wallet.spentInCurrentCyclePaise + safeAmount > wallet.allocatedOfflinePaise) {
      return { success: false, message: 'Offline transaction exceeds authorized spending cycle limit.' };
    }

    set((state) => ({
      wallet: {
        ...state.wallet,
        availableOfflineBalancePaise: state.wallet.availableOfflineBalancePaise - safeAmount,
        spentInCurrentCyclePaise: state.wallet.spentInCurrentCyclePaise + safeAmount,
      },
    }));

    return { success: true, message: 'Funds deducted from local offline reserve.' };
  },

  creditOfflineFunds: (amountPaise: number) => {
    const safeAmount = Math.round(amountPaise);
    set((state) => ({
      wallet: {
        ...state.wallet,
        availableOfflineBalancePaise: state.wallet.availableOfflineBalancePaise + safeAmount,
      },
    }));
  },

  resetCycleSpent: () => {
    set((state) => ({
      wallet: {
        ...state.wallet,
        spentInCurrentCyclePaise: 0,
      },
    }));
  },
}));
