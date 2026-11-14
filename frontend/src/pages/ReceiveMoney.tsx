import React from 'react';
import { QrCode, Radio, Copy, CheckCircle2 } from 'lucide-react';
import { MOCK_USER } from '../mock/mockData';
import { useNetworkStore } from '../store/useNetworkStore';

export const ReceiveMoney: React.FC = () => {
  const { isBleActive } = useNetworkStore();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(MOCK_USER.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-md mx-auto space-y-6 text-center">
      <div className="p-8 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md flex flex-col items-center">
        <span className="text-xs font-mono font-semibold text-emerald-400 mb-2">OFFLINE RECEIVE BEACON</span>
        <h2 className="text-lg font-bold text-white mb-6">Scan to Pay Over BLE</h2>

        {/* QR Code Placeholder with Fintech Aesthetics */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xl mb-6">
          <div className="w-52 h-52 bg-slate-900 rounded-xl flex flex-col items-center justify-center p-4 text-center">
            <QrCode className="w-32 h-32 text-electric-400 stroke-1" />
            <span className="text-[10px] font-mono text-slate-400 mt-2">P2P BLE KEY ENCODED</span>
          </div>
        </div>

        <div className="w-full space-y-2 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-navy-850 border border-navy-750">
            <span className="text-slate-400 font-mono text-xs">{MOCK_USER.upiId}</span>
            <button onClick={handleCopy} className="text-electric-400 hover:text-white flex items-center gap-1 font-semibold">
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-navy-850 border border-navy-750 text-slate-400">
            <span>Beacon Status:</span>
            <span className={`font-semibold ${isBleActive ? 'text-emerald-400' : 'text-slate-500'}`}>
              {isBleActive ? 'Broadcasting on BLE' : 'Beacon Disabled'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
