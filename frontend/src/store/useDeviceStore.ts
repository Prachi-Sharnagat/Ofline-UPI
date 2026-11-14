import { create } from 'zustand';
import { NearbyDevice } from '../types';
import { MOCK_NEARBY_DEVICES } from '../mock/mockData';

interface DeviceStore {
  devices: NearbyDevice[];
  isScanning: boolean;
  connectedDevice: NearbyDevice | null;
  startScan: () => void;
  stopScan: () => void;
  connectDevice: (id: string) => Promise<boolean>;
  disconnectDevice: (id: string) => void;
}

export const useDeviceStore = create<DeviceStore>((set, get) => ({
  devices: [...MOCK_NEARBY_DEVICES],
  isScanning: false,
  connectedDevice: MOCK_NEARBY_DEVICES[0], // Sharma Groceries POS default connected

  startScan: () => {
    set({ isScanning: true });
    setTimeout(() => {
      set({ isScanning: false });
    }, 3500);
  },

  stopScan: () => {
    set({ isScanning: false });
  },

  connectDevice: async (id: string) => {
    const { devices } = get();
    const target = devices.find((d) => d.id === id);
    if (!target) return false;

    // Set pairing state
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === id ? { ...d, pairingStatus: 'PAIRING' } : d
      ),
    }));

    await new Promise((res) => setTimeout(res, 1200));

    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === id
          ? { ...d, pairingStatus: 'CONNECTED' }
          : { ...d, pairingStatus: d.pairingStatus === 'CONNECTED' ? 'DISCONNECTED' : d.pairingStatus }
      ),
      connectedDevice: { ...target, pairingStatus: 'CONNECTED' },
    }));

    return true;
  },

  disconnectDevice: (id: string) => {
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === id ? { ...d, pairingStatus: 'DISCONNECTED' } : d
      ),
      connectedDevice: state.connectedDevice?.id === id ? null : state.connectedDevice,
    }));
  },
}));
