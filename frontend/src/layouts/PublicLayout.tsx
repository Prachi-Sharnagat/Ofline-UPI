import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { PrototypeDisclaimer } from '../components/common/PrototypeDisclaimer';
import { useAuthStore } from '../store/authStore';

export const PublicLayout: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();
  const isLanding = location.pathname === '/';

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans selection:bg-electric-500/30">
      {/* Top Header */}
      <header className="h-16 px-6 border-b border-navy-800/80 bg-navy-900/90 backdrop-blur sticky top-0 z-30 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-electric-600 to-electric-400 flex items-center justify-center text-white shadow-glow-sm">
            <Shield className="w-4 h-4 fill-white/20" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-white tracking-tight">Secure Offline UPI</span>
            <span className="ml-2 text-[9px] font-mono px-1.5 py-0.5 rounded bg-electric-500/10 text-electric-400 border border-electric-500/30">
              PROTOTYPE
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3 text-xs">
          {isLanding ? (
            <>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="px-3.5 py-1.5 rounded-lg bg-electric-600 hover:bg-electric-500 text-white font-semibold transition"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="text-slate-300 hover:text-white font-medium transition">
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="px-3.5 py-1.5 rounded-lg bg-electric-600 hover:bg-electric-500 text-white font-semibold transition"
                  >
                    Register
                  </Link>
                </>
              )}
            </>
          ) : (
            <Link to="/" className="text-slate-400 hover:text-white transition">
              Back to Overview
            </Link>
          )}
        </div>
      </header>

      {/* Global Disclaimer Banner */}
      <div className="max-w-7xl mx-auto w-full px-6 pt-4">
        <PrototypeDisclaimer compact />
      </div>

      {/* Page Content Outlet */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      {/* Minimal Footer */}
      <footer className="py-4 border-t border-navy-800/60 text-center text-[11px] text-slate-500 font-mono">
        Secure Offline UPI — Educational and Research Prototype. No real banking operations.
      </footer>
    </div>
  );
};
