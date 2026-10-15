import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, RefreshCw, Mail, Phone, Lock, LogOut } from 'lucide-react';

export const PendingApproval: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-slate-900 border border-amber-800/80 rounded-2xl p-8 shadow-2xl space-y-6 text-center">
        <div className="w-16 h-16 rounded-full bg-amber-950/80 border border-amber-700 mx-auto flex items-center justify-center text-amber-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-950/90 text-amber-300 border border-amber-800">
            ACCOUNT STATUS: PENDING VERIFICATION
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">
            Account Under Administrative Review
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
            Welcome, <span className="text-slate-200 font-semibold">{user?.fullName}</span> ({user?.companyName}). In accordance with Japanese vehicle export regulations and USS auction membership guidelines, all client accounts must be manually validated by our compliance officers.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-3 text-xs text-slate-300">
          <div className="font-semibold text-slate-200 flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-500" />
            Security & Access Boundary:
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-400">
            <li>Vehicle auction inventory and Japanese lot inspection sheets remain restricted.</li>
            <li>Bid authorization requests and deposit ledgers will be unlocked upon approval.</li>
            <li>Required initial security deposit ceiling: ¥{(user?.requiredDepositJpy || 100000).toLocaleString()}.</li>
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-around gap-4 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-500" />
            compliance@tokyoglobal-export.jp
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-500" />
            +81 3 5555 0199 (Tokyo Desk)
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex-1 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Check Approval Status
          </button>
          <button
            onClick={logout}
            className="py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
