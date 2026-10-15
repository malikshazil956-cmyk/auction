import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import { Activity, Search, Shield, Filter, Eye } from 'lucide-react';
import { Modal } from '../../components/Modal';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSearch, setActionSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (actionSearch) queryParams.set('action', actionSearch);
      queryParams.set('limit', '150');

      const data = await apiRequest<any[]>(`/api/admin/audit-logs?${queryParams.toString()}`);
      setLogs(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load audit logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionSearch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-amber-500" />
            Security & Compliance Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Tamper-evident system log tracking administrative state changes, KYC reviews, financial ledger postings, and bidding locks.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Filter by action (e.g. bid, client)..."
            value={actionSearch}
            onChange={(e) => setActionSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500 font-mono"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading audit logs...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : logs.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-500 font-mono">
          No audit entries matching filter.
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3">Timestamp (UTC/JST)</th>
                  <th className="px-5 py-3">Actor & Role</th>
                  <th className="px-5 py-3">Action Event</th>
                  <th className="px-5 py-3">Target Entity</th>
                  <th className="px-5 py-3">IP Address</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-200 block">{log.actor_email || 'System'}</span>
                      <span className="text-[10px] text-slate-500 uppercase">{log.actor_role || 'Daemon'}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded font-bold bg-amber-950/60 text-amber-300 border border-amber-800/60">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      <span className="text-[10px] text-slate-500 uppercase block">{log.target_type}</span>
                      <span className="truncate max-w-[120px] block">{log.target_id || '-'}</span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{log.ip_address || 'Internal'}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                        title="View payload"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedLog && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedLog(null)}
          title={`Audit Record: ${selectedLog.action}`}
          subtitle={`Log ID: ${selectedLog.id} &bull; ${new Date(selectedLog.created_at).toLocaleString()}`}
        >
          <div className="space-y-4 text-xs font-mono">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div>Actor: <strong className="text-slate-100">{selectedLog.actor_email || 'System'}</strong></div>
              <div>Role: <strong className="text-slate-100">{selectedLog.actor_role}</strong></div>
              <div>Target Type: <strong className="text-slate-100">{selectedLog.target_type}</strong></div>
              <div>Target ID: <strong className="text-slate-100">{selectedLog.target_id}</strong></div>
              <div>IP Address: <strong className="text-slate-100">{selectedLog.ip_address || 'Local'}</strong></div>
            </div>

            <div>
              <span className="text-[10px] uppercase text-slate-400 block mb-1">Sanitized Event Details JSON:</span>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 text-xs overflow-x-auto scrollbar-thin">
                {JSON.stringify(JSON.parse(selectedLog.details_json || '{}'), null, 2)}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
