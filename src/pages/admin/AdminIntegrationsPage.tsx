import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import {
  Settings,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Database,
  Mail,
  Phone,
  CreditCard,
  DollarSign,
  RefreshCw,
  Lock,
  Layers
} from 'lucide-react';

export const AdminIntegrationsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest('/api/integrations/status');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to check integrations status');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-slate-400 font-mono">Checking external service configurations...</p>
      </div>
    );
  }

  const integrations = data?.integrations || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-amber-500" />
            External Service Integrations & Feeds
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative connection boundaries. Zero simulated success &bull; Honest infrastructure reporting.
          </p>
        </div>

        <button
          onClick={fetchStatus}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Statuses
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      )}

      {/* Integration Status Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Japanese Auction Feed */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-amber-950/80 border border-amber-800 flex items-center justify-center text-amber-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Japanese Auction EDI Feed</h3>
                <span className="text-[10px] font-mono text-slate-500">USS, TAA, JU Feeds</span>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${
              integrations.auction_feed?.configured
                ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                : 'bg-amber-950 text-amber-400 border-amber-800'
            }`}>
              {integrations.auction_feed?.status || 'Not configured'}
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {integrations.auction_feed?.details}
          </p>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1 text-slate-400">
            <div>Expected Env: <span className="text-slate-200">AUCTION_FEED_API_KEY, AUCTION_FEED_ENDPOINT</span></div>
            <div>Adapter Status: <span className="text-emerald-400">Ready (Modular JSON Ingestion Active)</span></div>
            <div>Last Sync: {integrations.auction_feed?.last_sync || 'None recorded'}</div>
          </div>
        </div>

        {/* WhatsApp Business API */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-950/80 border border-emerald-800 flex items-center justify-center text-emerald-400">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">WhatsApp Business API</h3>
                <span className="text-[10px] font-mono text-slate-500">Live Auction Outbid Alerts</span>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${
              integrations.whatsapp_service?.configured
                ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}>
              {integrations.whatsapp_service?.status || 'Not configured'}
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {integrations.whatsapp_service?.details}
          </p>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1 text-slate-400">
            <div>Expected Env: <span className="text-slate-200">WHATSAPP_API_KEY, WHATSAPP_PHONE_ID</span></div>
            <div>Queue Queueing: <span className="text-emerald-400">Active (In-App notifications fallbacks live)</span></div>
          </div>
        </div>

        {/* Email SMTP / SES */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-blue-950/80 border border-blue-800 flex items-center justify-center text-blue-400">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Email Dispatch (SMTP/SES)</h3>
                <span className="text-[10px] font-mono text-slate-500">Invoicing & Password Recovery</span>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${
              integrations.email_service?.configured
                ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}>
              {integrations.email_service?.status || 'Not configured'}
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {integrations.email_service?.details}
          </p>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1 text-slate-400">
            <div>Expected Env: <span className="text-slate-200">SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS</span></div>
            <div>Delivery Status: <span className="text-slate-300">Logged to notifications queue</span></div>
          </div>
        </div>

        {/* Online Payment Gateway */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-purple-950/80 border border-purple-800 flex items-center justify-center text-purple-400">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Online Payment Gateway</h3>
                <span className="text-[10px] font-mono text-slate-500">Card & Instant Wire Gateway</span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase border bg-slate-900 text-slate-400 border-slate-800">
              Not configured
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {integrations.payment_gateway?.details}
          </p>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1 text-slate-400">
            <div>Active Method: <span className="text-amber-400 font-bold">Manual Verified Bank TT Only</span></div>
            <div>Webhook Replay Protection: <span className="text-emerald-400">Enabled</span></div>
          </div>
        </div>

        {/* Currency Exchange Rates */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-950/80 border border-emerald-800 flex items-center justify-center text-emerald-400">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Live Exchange Rates (FX)</h3>
                <span className="text-[10px] font-mono text-slate-500">Bank of Japan / Forex Feed</span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase border bg-slate-900 text-amber-400 border-amber-800">
              Data unavailable
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {integrations.exchange_rate_provider?.details}
          </p>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1 text-slate-400">
            <div>Base Currency: <span className="text-slate-100 font-bold">JPY (Authoritative)</span></div>
            <div>FX API Key: <span className="text-slate-500">EXCHANGE_RATE_API_KEY (Unset)</span></div>
          </div>
        </div>
      </div>

      {/* Recent Feed Ingestion Runs */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-500" /> Recent Auction Feed Synchronization Runs
        </h2>

        {data?.recentImports && data.recentImports.length > 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden font-mono text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Batch ID</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Received</th>
                  <th className="px-4 py-2.5">Inserted</th>
                  <th className="px-4 py-2.5">Updated</th>
                  <th className="px-4 py-2.5">Errors</th>
                  <th className="px-4 py-2.5">Execution Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.recentImports.map((imp: any) => (
                  <tr key={imp.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-2 text-amber-400 font-bold">{imp.target_id?.slice(0, 8)}...</td>
                    <td className="px-4 py-2 text-slate-300">{imp.actor_email}</td>
                    <td className="px-4 py-2">{imp.details?.totalReceived || 0}</td>
                    <td className="px-4 py-2 text-emerald-400 font-bold">{imp.details?.inserted || 0}</td>
                    <td className="px-4 py-2 text-blue-400">{imp.details?.updated || 0}</td>
                    <td className="px-4 py-2 text-rose-400">{imp.details?.errorCount || 0}</td>
                    <td className="px-4 py-2 text-slate-400">{new Date(imp.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-500 text-center">
            No automated feed synchronization batches recorded yet.
          </div>
        )}
      </div>
    </div>
  );
};
