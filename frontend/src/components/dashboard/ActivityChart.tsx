import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatPaise } from '../../utils/currency';
import { MOCK_CHART_ACTIVITY } from '../../mock/mockData';

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-3 rounded-xl bg-navy-900 border border-navy-700 shadow-xl text-xs space-y-1">
        <div className="font-bold text-slate-200 border-b border-navy-800 pb-1">{label}</div>
        <div className="text-rose-400 flex items-center justify-between gap-4">
          <span>Spent:</span>
          <span className="font-mono font-semibold">{formatPaise(payload[0]?.value || 0)}</span>
        </div>
        <div className="text-emerald-400 flex items-center justify-between gap-4">
          <span>Received:</span>
          <span className="font-mono font-semibold">{formatPaise(payload[1]?.value || 0)}</span>
        </div>
        <div className="text-slate-400 text-[10px] pt-1">
          Offline P2P Count: {payload[0]?.payload?.offlineCount || 0} txns
        </div>
      </div>
    );
  }
  return null;
};

export const ActivityChart: React.FC = () => {
  return (
    <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
        <div>
          <h3 className="text-sm font-bold text-white tracking-tight">Offline Payment Activity</h3>
          <p className="text-[11px] text-slate-400">7-day volume (integer paise converted to INR display)</p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-electric-500" />
            <span>Debits</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Credits</span>
          </div>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={MOCK_CHART_ACTIVITY} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="spentGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="receivedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
            <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#64748B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `₹${v / 100}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="spentPaise"
              stroke="#3B82F6"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#spentGradient)"
              name="Spent"
            />
            <Area
              type="monotone"
              dataKey="receivedPaise"
              stroke="#10B981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#receivedGradient)"
              name="Received"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
