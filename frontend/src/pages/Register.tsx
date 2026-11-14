import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Key, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { PrototypeDisclaimer } from '../components/common/PrototypeDisclaimer';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [fullName, setFullName] = useState('Prachi Sharnagat');
  const [upiId, setUpiId] = useState('prachi@okaxis');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [pin, setPin] = useState('1234');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !upiId.includes('@') || pin.length !== 4) {
      setError('Please fill all fields accurately (UPI PIN must be 4 digits).');
      return;
    }
    setError('');

    const res = await login({ upiId, pin });
    if (!res.success) {
      setError(res.message || 'Registration failed.');
      return;
    }

    navigate('/dashboard', { replace: true });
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
            <h2 className="text-lg font-bold text-white tracking-tight">Provision Offline Device</h2>
            <p className="text-xs text-slate-400">Generate local Ed25519 keypair</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Full Legal Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">UPI ID (VPA)</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Mobile Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Setup 4-Digit PIN</label>
            <input
              type="password"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-navy-850 border border-navy-700 text-slate-200 text-xs focus:outline-none focus:border-electric-500 font-mono tracking-widest"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-3 py-3 px-4 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-glow-sm transition"
          >
            <Key className="w-4 h-4" />
            <span>Generate Keys & Register</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-navy-800 text-center text-xs text-slate-400">
          <span>Already registered? </span>
          <Link to="/login" className="text-electric-400 font-semibold hover:text-electric-300">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
