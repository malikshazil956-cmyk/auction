import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import { BarChart3, TrendingUp, Gavel, Wallet, Car, Users, CheckCircle2 } from 'lucide-react';

export const AdminAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      setIsLoading(true);
      try {
        const res = await apiRequest('/api/admin/analytics');
        setData(res);
      } catch (err: any) {
        setError(err.message || 'Failed to load business analytics.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-slate-400 font-mono">Aggregating database statistics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-amber-500" />
          Auction Desk Performance Analytics
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Metrics computed strictly from verified database records. Zero fabricated telemetry or mock statistics.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Total Bid Authorizations</span>
          <div className="text-3xl font-black font-mono text-slate-100">
            {data?.bidding?.totalRequests || 0}
          </div>
          <span className="text-[11px] text-slate-500 font-mono block">
            {data?.bidding?.won || 0} won &bull; {data?.bidding?.lost || 0} lost &bull; {data?.bidding?.pending || 0} in review
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400">Verified Hall Win Rate</span>
          <div className="text-3xl font-black font-mono text-emerald-400">
            {data?.bidding?.winRatePercent !== null ? `${data.bidding.winRatePercent}%` : 'N/A'}
          </div>
          <span className="text-[11px] text-slate-500 font-mono block">
            Ratio of won lots to concluded auctions
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-amber-400">Total Billed Invoices</span>
          <div className="text-2xl font-black font-mono text-slate-100">
            ¥{(data?.finances?.totalInvoicedJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 font-mono block">
            Gross commercial invoice volume in JPY
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-sky-400">Verified Client Deposits</span>
          <div className="text-2xl font-black font-mono text-sky-300">
            ¥{(data?.finances?.verifiedDepositsJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 font-mono block">
            Confirmed banking receipts in Japan
          </span>
        </div>
      </div>

      {/* Popular Vehicle Models in Inventory */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
          <Car className="w-4 h-4 text-amber-500" /> Most Frequent Vehicle Models in Inventory
        </h2>

        {data?.popularModels && data.popularModels.length > 0 ? (
          <div className="space-y-2">
            {data.popularModels.map((m: any, idx: number) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between font-mono text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-900 flex items-center justify-center text-slate-400 text-xs font-bold">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-slate-200">{m.make} {m.model}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded bg-slate-900 text-amber-400 border border-slate-800 text-xs">
                  {m.count} lots recorded
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-500 font-mono">
            No lot data recorded to generate model distribution.
          </div>
        )}
      </div>
    </div>
  );
};
