import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  Car,
  Shield,
  Eye,
  Calculator,
  Users,
  Gavel,
  LogOut,
  LogIn,
  Layers,
  ArrowRight
} from 'lucide-react';

interface DemoPreviewBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onSelectSampleLot: () => void;
}

export const DemoPreviewBar: React.FC<DemoPreviewBarProps> = ({
  currentView,
  onNavigate,
  onSelectSampleLot
}) => {
  const { user, logout } = useAuth();

  return (
    <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 border-b border-amber-500/30 text-slate-100 text-xs px-4 py-2 shadow-inner">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Indicator & Description */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-black uppercase bg-amber-500 text-slate-950 tracking-wider">
              DEMO PREVIEW
            </span>
            <span className="text-slate-300 text-xs hidden sm:inline">
              Realistic Japanese vehicle auction catalog loaded for visual design review.
            </span>
          </div>
        </div>

        {/* Right: Quick View Switchers */}
        <div className="flex items-center flex-wrap gap-1.5 font-mono text-[11px]">
          <span className="text-slate-400 hidden xl:inline text-[10px] uppercase font-bold mr-1">
            Design Switcher:
          </span>

          <button
            onClick={() => onNavigate('inventory')}
            className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-all ${
              currentView === 'inventory'
                ? 'bg-amber-400 text-slate-950 font-bold shadow'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
            }`}
          >
            <Car className="w-3 h-3" />
            Auction Grid
          </button>

          <button
            onClick={onSelectSampleLot}
            className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-all ${
              currentView === 'lot-detail'
                ? 'bg-amber-400 text-slate-950 font-bold shadow'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
            }`}
          >
            <Eye className="w-3 h-3" />
            Car Detail Page
          </button>

          <button
            onClick={() => onNavigate('calculator')}
            className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-all ${
              currentView === 'calculator'
                ? 'bg-amber-400 text-slate-950 font-bold shadow'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
            }`}
          >
            <Calculator className="w-3 h-3" />
            Cost Calculator
          </button>

          <button
            onClick={() => onNavigate('admin-dashboard')}
            className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-all ${
              currentView.startsWith('admin')
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60'
            }`}
          >
            <Shield className="w-3 h-3" />
            Admin Operations
          </button>

          {user ? (
            <button
              onClick={logout}
              title={`Logged in as ${user.email} (${user.role})`}
              className="px-2 py-1 rounded bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-rose-400 border border-slate-800 text-[10px] flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              Sign Out
            </button>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              className="px-2.5 py-1 rounded bg-slate-950 hover:bg-slate-900 text-amber-400 border border-slate-800 text-[11px] font-bold flex items-center gap-1"
            >
              <LogIn className="w-3 h-3" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
