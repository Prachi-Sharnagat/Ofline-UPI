import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, Lock, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { PrototypeDisclaimer } from '../components/common/PrototypeDisclaimer';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading } = useAuthStore();

  const [upiId, setUpiId] = useState('prachi@okaxis');
  const [pin, setPin] = useState('1234');
  const [error, setError] = useState('');

  const fromLocation = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const res = await login({ upiId, pin });
    if (!res.success) {
      setError(res.message || 'Authentication failed. Please verify credentials.');
      return;
    }

    // Redirect to intended route or dashboard
    navigate(fromLocation, { replace: true });
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col justify-center items-center p-6 selection:bg-electric-500/30">
      <div className="max-w-md w-full mb-6">
        <PrototypeDisclaimer compact />
      </div>

      <div className="max-w-md w-full bg-navy-900 border border-navy-700/80 rounded-2xl p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-electric-600 to-electric-400 flex items-center justify-center text-white shadow-glow-sm">
            <Shield className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Offline Wallet Sign In</h2>
            <p className="text-xs text-slate-400">Device keystore authorization portal</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">UPI ID (VPA)</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. username@okbank"
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 focus:ring-1 focus:ring-electric-500 transition font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Secure 4-Digit UPI PIN</label>
            <input
              type="password"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 focus:ring-1 focus:ring-electric-500 transition font-mono tracking-widest"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-electric-600 hover:bg-electric-500 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-glow-sm transition"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Authorizing Keystore...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Unlock Offline Keystore</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-navy-800 text-center text-xs text-slate-400">
          <span>New device? </span>
          <Link to="/register" className="text-electric-400 font-semibold hover:text-electric-300">
            Provision Keypair
          </Link>
        </div>
      </div>
    </div>
  );
};
