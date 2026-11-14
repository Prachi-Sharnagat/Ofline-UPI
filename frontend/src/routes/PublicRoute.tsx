import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Shield, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const PublicRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center text-slate-200">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-electric-600 to-electric-400 flex items-center justify-center text-white mb-4 shadow-glow">
          <Shield className="w-6 h-6 fill-white/20 animate-pulse" />
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-electric-400" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    // Redirect authenticated users away from public login/register to dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
