import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Zap, Radio, Lock, ArrowRight } from 'lucide-react';
import { PrototypeDisclaimer } from '../components/common/PrototypeDisclaimer';

export const Landing: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans selection:bg-electric-500/30">
      {/* Header */}
      <header className="h-20 max-w-7xl mx-auto w-full px-6 flex items-center justify-between border-b border-navy-800/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-electric-600 to-electric-400 flex items-center justify-center text-white shadow-glow-sm">
            <Shield className="w-6 h-6 fill-white/20" />
          </div>
          <div>
            <span className="font-extrabold text-base text-white tracking-tight">Secure Offline UPI</span>
            <span className="ml-2 text-[10px] font-mono px-2 py-0.5 rounded bg-electric-500/10 text-electric-400 border border-electric-500/30">
              RESEARCH PROTOTYPE
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-xs font-semibold text-slate-300 hover:text-white transition">
            Sign In
          </Link>
          <Link
            to="/dashboard"
            className="px-4 py-2 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-semibold text-xs shadow-glow-sm transition"
          >
            Launch Prototype
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-16 flex flex-col items-center text-center">
        <div className="max-w-3xl mb-8">
          <PrototypeDisclaimer />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-electric-500/10 border border-electric-500/30 text-electric-400 text-xs font-mono mb-6">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Zero-Internet Bluetooth Low Energy Protocol</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight max-w-4xl leading-tight">
          Next-Generation{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric-400 via-cyan-400 to-emerald-400">
            Offline P2P Payments
          </span>{' '}
          with Cryptographic Verification.
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
          Overcome connectivity dead zones. Exchange cryptographically verifiable transactions between nearby devices using Bluetooth Low Energy, protected against replay attacks and double-spending.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-electric-600 hover:bg-electric-500 text-white font-bold text-sm shadow-glow transition group"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            to="/login"
            className="px-6 py-3.5 rounded-xl bg-navy-850 hover:bg-navy-800 border border-navy-700 text-slate-200 font-semibold text-sm transition"
          >
            Authentication Portal
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-5xl w-full text-left">
          <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
            <div className="w-10 h-10 rounded-xl bg-electric-500/10 border border-electric-500/20 text-electric-400 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Ed25519 Signatures</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every offline payment packet is signed with the payer's private key over canonical JSON. Any modified amount or payload fails verification immediately.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Replay & Double-Spend Defense</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Monotonic nonces prevent replaying captured BLE packets. Hash chains and sequence numbers detect concurrent double spending during reconciliation.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-navy-900 border border-navy-700/80 shadow-md">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
              <Radio className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">WAL Crash Resilience</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Write-Ahead Logging (WAL) and SHA-256 state checksums ensure unexpected device power loss or wireless drops roll back cleanly without silent corruption.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
