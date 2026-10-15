import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import {
  Shield,
  Users,
  Gavel,
  Wallet,
  Car,
  FileText,
  Ship,
  Settings,
  Activity,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (view: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const [statsData, logsData] = await Promise.all([
          apiRequest<any>('/api/admin/analytics'),
          apiRequest<any[]>('/api/admin/audit-logs?limit=8')
        ]);
        setAnalytics(statsData);
        setRecentLogs(logsData);
      } catch (err: any) {
        console.error('Failed to load admin dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-slate-400 font-mono">Loading operations desk metrics...</p>
      </div>
    );
  }

  const safeLogs = Array.isArray(recentLogs) ? recentLogs : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-red-950/80 text-red-300 border border-red-800 mb-1">
            <Shield className="w-3.5 h-3.5" />
            ADMINISTRATIVE COMMAND CONSOLE
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">
            Tokyo Export Operations Desk
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time auction house bidding control, client KYC verification, and financial ledger oversight.
          </p>
        </div>
      </div>

      {/* Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Client Applications */}
        <div
          onClick={() => onNavigate('admin-clients')}
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/60 cursor-pointer transition-all shadow-xl space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Pending Registrations</span>
            <Users className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black font-mono text-slate-100 group-hover:text-amber-400 transition-colors">
            {analytics?.clients?.pending || 0}
          </div>
          <span className="text-[11px] text-slate-500 block">
            {analytics?.clients?.approved || 0} approved dealers active
          </span>
        </div>

        {/* Incoming Bid Requests */}
        <div
          onClick={() => onNavigate('admin-bids')}
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-blue-500/60 cursor-pointer transition-all shadow-xl space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Bids Pending Review</span>
            <Gavel className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-black font-mono text-slate-100 group-hover:text-blue-400 transition-colors">
            {analytics?.bidding?.pending || 0}
          </div>
          <span className="text-[11px] text-slate-500 block">
            {analytics?.bidding?.approved || 0} approved for hall bidding
          </span>
        </div>

        {/* Active Auction Lots */}
        <div
          onClick={() => onNavigate('admin-inventory')}
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/60 cursor-pointer transition-all shadow-xl space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Active Auction Lots</span>
            <Car className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-3xl font-black font-mono text-slate-100 group-hover:text-emerald-400 transition-colors">
            {analytics?.inventory?.activeLots || 0}
          </div>
          <span className="text-[11px] text-slate-500 block">
            {analytics?.inventory?.totalLots || 0} total lots in database
          </span>
        </div>

        {/* Win Rate */}
        <div
          onClick={() => onNavigate('admin-analytics')}
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-purple-500/60 cursor-pointer transition-all shadow-xl space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Hall Win Rate</span>
            <CheckCircle2 className="w-5 h-5 text-purple-400" />
          </div>
          <div className="text-3xl font-black font-mono text-slate-100 group-hover:text-purple-400 transition-colors">
            {analytics?.bidding?.winRatePercent != null ? `${analytics.bidding.winRatePercent}%` : 'N/A'}
          </div>
          <span className="text-[11px] text-slate-500 block">
            {analytics?.bidding?.won || 0} won &bull; {analytics?.bidding?.lost || 0} outbid
          </span>
        </div>
      </div>

      {/* Operational Modules Navigation Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200">
          Operational Subsystems
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => onNavigate('admin-clients')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-amber-400 transition-colors">
                Dealer KYC & Accounts
              </div>
              <div className="text-xs text-slate-400">Review registrations, set deposit thresholds</div>
            </div>
            <Users className="w-5 h-5 text-slate-500 group-hover:text-amber-400" />
          </button>

          <button
            onClick={() => onNavigate('admin-bids')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-blue-400 transition-colors">
                Live Bidding Desk
              </div>
              <div className="text-xs text-slate-400">Lock requests, record bids & hammer prices</div>
            </div>
            <Gavel className="w-5 h-5 text-slate-500 group-hover:text-blue-400" />
          </button>

          <button
            onClick={() => onNavigate('admin-inventory')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-emerald-400 transition-colors">
                Auction Feed Adapter
              </div>
              <div className="text-xs text-slate-400">Inspect data schema, run batch imports</div>
            </div>
            <Car className="w-5 h-5 text-slate-500 group-hover:text-emerald-400" />
          </button>

          <button
            onClick={() => onNavigate('admin-deposits')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-amber-400 transition-colors">
                Deposit Ledger
              </div>
              <div className="text-xs text-slate-400">Verify client bank wires & adjustments</div>
            </div>
            <Wallet className="w-5 h-5 text-slate-500 group-hover:text-amber-400" />
          </button>

          <button
            onClick={() => onNavigate('admin-invoices')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-amber-400 transition-colors">
                Export Invoicing
              </div>
              <div className="text-xs text-slate-400">Generate statements, export formula-safe CSV</div>
            </div>
            <FileText className="w-5 h-5 text-slate-500 group-hover:text-amber-400" />
          </button>

          <button
            onClick={() => onNavigate('admin-integrations')}
            className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <div className="font-bold text-slate-200 text-sm group-hover:text-amber-400 transition-colors">
                Integration Health
              </div>
              <div className="text-xs text-slate-400">Honest feed, WhatsApp & SMTP statuses</div>
            </div>
            <Settings className="w-5 h-5 text-slate-500 group-hover:text-amber-400" />
          </button>
        </div>
      </div>

      {/* Recent Security & Operations Audit Trail Stream */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-500" /> Recent Security & Operations Audit Stream
          </h2>
          <button
            onClick={() => onNavigate('admin-audit')}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            View Complete Audit Trail &rarr;
          </button>
        </div>

        <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden font-mono text-xs shadow-xl">
          <table className="w-full text-left">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {safeLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-2 text-amber-300 font-bold">{log.action}</td>
                  <td className="px-4 py-2 text-slate-300">{log.actor_email || 'System'}</td>
                  <td className="px-4 py-2 text-slate-400">{log.target_type}</td>
                  <td className="px-4 py-2 text-slate-400">{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
