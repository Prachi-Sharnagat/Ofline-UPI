import React from 'react';
import { Radio, RefreshCw, CheckCircle2, Battery, Signal, Unlink } from 'lucide-react';
import { useDeviceStore } from '../store/useDeviceStore';
import { useNetworkStore } from '../store/useNetworkStore';

export const NearbyDevices: React.FC = () => {
  const { devices, isScanning, startScan, connectDevice, disconnectDevice } = useDeviceStore();
  const { isBleActive } = useNetworkStore();

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Nearby Bluetooth LE Devices</h2>
            <p className="text-xs text-slate-400">Discover peer smartphones and merchant terminals within wireless range</p>
          </div>

          <button
            onClick={startScan}
            disabled={isScanning || !isBleActive}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 disabled:opacity-50 text-white font-bold text-xs shadow-glow-sm transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Scanning Airwaves...' : 'Scan Nearby'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {devices.map((d) => {
            const isConnected = d.pairingStatus === 'CONNECTED';
            const isPairing = d.pairingStatus === 'PAIRING';

            return (
              <div
                key={d.id}
                className={`p-4 rounded-xl border transition-all ${
                  isConnected
                    ? 'bg-electric-950/20 border-electric-500/40 shadow-glow-sm'
                    : 'bg-navy-850 border-navy-750 hover:border-navy-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{d.name}</span>
                      {isConnected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">{d.upiId}</p>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-navy-800 text-slate-400 border border-navy-700">
                    {d.distanceApprox}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-slate-400 mt-3 pt-3 border-t border-navy-800/80">
                  <div className="flex items-center gap-1">
                    <Signal className="w-3.5 h-3.5 text-electric-400" />
                    <span>{d.rssi} dBm</span>
                  </div>
                  {d.batteryLevel && (
                    <div className="flex items-center gap-1">
                      <Battery className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{d.batteryLevel}%</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex justify-end">
                  {isConnected ? (
                    <button
                      onClick={() => disconnectDevice(d.id)}
                      className="px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-rose-950/40 hover:text-rose-400 border border-navy-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition"
                    >
                      <Unlink className="w-3 h-3" />
                      <span>Disconnect</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => connectDevice(d.id)}
                      disabled={isPairing}
                      className="px-3.5 py-1.5 rounded-lg bg-electric-600 hover:bg-electric-500 text-white text-xs font-semibold shadow-sm transition"
                    >
                      {isPairing ? 'Pairing...' : 'Connect (BLE)'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
