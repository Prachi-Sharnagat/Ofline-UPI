import React from 'react';
import { User, Cpu, Shield, Bell } from 'lucide-react';
import { MOCK_USER } from '../mock/mockData';

export const Settings: React.FC = () => {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
        <h2 className="text-base font-bold text-white mb-4">Device & Identity Settings</h2>

        <div className="space-y-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Device Identifier</label>
            <input
              type="text"
              readOnly
              value={MOCK_USER.deviceId}
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-300 font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Public Key (Ed25519)</label>
            <textarea
              readOnly
              rows={2}
              value={MOCK_USER.publicKey}
              className="w-full px-3.5 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-400 font-mono text-[11px]"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Virtual Payment Address</label>
            <input
              type="text"
              readOnly
              value={MOCK_USER.upiId}
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-300 font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
