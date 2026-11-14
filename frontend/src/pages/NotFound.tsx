import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const NotFound: React.FC = () => {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center selection:bg-electric-500/30">
      <div className="w-16 h-16 rounded-2xl bg-navy-900 border border-navy-750 flex items-center justify-center text-electric-400 mb-6 shadow-glow-sm">
        <Compass className="w-8 h-8 animate-pulse" />
      </div>

      <span className="text-xs font-mono font-bold text-electric-400 uppercase tracking-widest mb-2">
        Error 404
      </span>

      <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">
        Route Not Found
      </h1>

      <p className="text-xs text-slate-400 max-w-md leading-relaxed mb-8">
        The requested endpoint or path is not registered in the Secure Offline UPI client routing table.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-bold text-xs shadow-glow-sm transition"
        >
          <span>{isAuthenticated ? 'Return to Dashboard' : 'Go to Homepage'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="mt-12 flex items-center gap-2 text-[11px] font-mono text-slate-600">
        <Shield className="w-3.5 h-3.5" />
        <span>Secure Offline UPI Client Router</span>
      </div>
    </div>
  );
};
