import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeType?: 'success' | 'warning' | 'info' | 'neutral';
  progress?: {
    current: number;
    max: number;
    label: string;
  };
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeType = 'neutral',
  progress,
}) => {
  const badgeStyles = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    info: 'bg-electric-500/10 text-electric-400 border-electric-500/20',
    neutral: 'bg-slate-800 text-slate-400 border-slate-700',
  }[badgeType];

  const percent = progress && progress.max > 0 ? Math.min(100, Math.round((progress.current / progress.max) * 100)) : 0;

  return (
    <div className="p-5 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md hover:border-navy-600 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-400">{title}</span>
          <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-electric-400">
            <Icon className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-black text-white tracking-tight">{value}</span>
          {badge && (
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${badgeStyles}`}>
              {badge}
            </span>
          )}
        </div>

        {subtitle && <p className="text-[11px] text-slate-400 mt-1">{subtitle}</p>}
      </div>

      {progress && (
        <div className="mt-4 pt-3 border-t border-navy-800">
          <div className="flex justify-between text-[11px] text-slate-400 mb-1.5 font-medium">
            <span>{progress.label}</span>
            <span>{percent}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-navy-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percent > 85 ? 'bg-amber-400' : 'bg-gradient-to-r from-electric-500 to-cyan-400'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
