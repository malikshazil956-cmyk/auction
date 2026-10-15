import React, { useState, useEffect } from 'react';
import { User, ClientBalance } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Wallet,
  Settings,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

export const AdminClientsPage: React.FC = () => {
  const [clients, setClients] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Selected client for status modal
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [modalType, setModalType] = useState<'status' | 'settings' | null>(null);

  // Status update form
  const [targetStatus, setTargetStatus] = useState<string>('approved');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Settings update form
  const [requiredDepositJpy, setRequiredDepositJpy] = useState<number>(100000);
  const [customCommissionJpy, setCustomCommissionJpy] = useState<string>('');
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);

  const fetchClients = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') queryParams.set('status', statusFilter);
      if (search) queryParams.set('search', search);

      const data = await apiRequest<any[]>(`/api/admin/clients?${queryParams.toString()}`);
      setClients(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load client accounts.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [statusFilter]);

  const handleOpenStatusModal = (client: any, desiredStatus: string) => {
    setSelectedClient(client);
    setTargetStatus(desiredStatus);
    setRejectionReason(client.rejection_reason || '');
    setAdminNotes(client.admin_notes || '');
    setModalType('status');
  };

  const handleOpenSettingsModal = (client: any) => {
    setSelectedClient(client);
    setRequiredDepositJpy(client.required_deposit_jpy || 100000);
    setCustomCommissionJpy(client.custom_commission_jpy ? String(client.custom_commission_jpy) : '');
    setAdminNotes(client.admin_notes || '');
    setModalType('settings');
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    setIsUpdatingStatus(true);
    try {
      await apiRequest(`/api/admin/clients/${selectedClient.id}/status`, {
        method: 'POST',
        body: {
          status: targetStatus,
          rejectionReason: targetStatus === 'rejected' ? rejectionReason : null,
          adminNotes: adminNotes || null
        }
      });
      setModalType(null);
      await fetchClients();
    } catch (err: any) {
      alert(err.message || 'Failed to update client status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    setIsUpdatingSettings(true);
    try {
      await apiRequest(`/api/admin/clients/${selectedClient.id}/settings`, {
        method: 'POST',
        body: {
          requiredDepositJpy: Number(requiredDepositJpy),
          customCommissionJpy: customCommissionJpy ? Number(customCommissionJpy) : null,
          adminNotes: adminNotes || null
        }
      });
      setModalType(null);
      await fetchClients();
    } catch (err: any) {
      alert(err.message || 'Failed to update settings');
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-500" />
            Dealer Compliance & Client Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            KYC accreditation, approval/rejection workflows, deposit ceilings, and custom commission rates.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading client accounts...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : clients.length === 0 ? (
        <EmptyState
          title="No Client Accounts Found"
          description="There are currently no overseas dealer accounts matching the selected filter criteria."
          badge="ZERO CLIENTS"
        />
      ) : (
        <div className="space-y-4">
          {clients.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors shadow-xl space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-bold text-slate-100">{c.company_name}</h3>
                    <StatusBadge status={c.status} />
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 text-slate-400 border border-slate-800">
                      {c.country}
                    </span>
                    {c.hasTradeLicense && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800">
                        License Attached
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Contact: <strong className="text-slate-200">{c.full_name}</strong> &bull; {c.email} &bull; WhatsApp: {c.whatsapp}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    Registered: {new Date(c.created_at).toLocaleString()}
                    {c.approved_at && ` &bull; Approved: ${new Date(c.approved_at).toLocaleDateString()}`}
                  </div>
                </div>

                {/* Ledger & limits breakdown */}
                <div className="flex items-center gap-6 font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Available Deposit</span>
                    <span className="text-sm font-bold text-emerald-400">
                      ¥{(c.balance?.availableBalanceJpy || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="border-l border-slate-800 pl-4">
                    <span className="text-[10px] text-slate-500 uppercase block">Required Deposit</span>
                    <span className="text-slate-200 font-bold">¥{c.required_deposit_jpy?.toLocaleString()}</span>
                  </div>
                  <div className="border-l border-slate-800 pl-4">
                    <span className="text-[10px] text-slate-500 uppercase block">Custom Commission</span>
                    <span className="text-slate-200">
                      {c.custom_commission_jpy ? `¥${c.custom_commission_jpy.toLocaleString()}` : 'Default (¥85,000)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Administrative Notes / Rejection Reason */}
              {(c.admin_notes || c.rejection_reason) && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1">
                  {c.rejection_reason && (
                    <div className="text-rose-400">Rejection Notice: {c.rejection_reason}</div>
                  )}
                  {c.admin_notes && (
                    <div className="text-slate-400">Internal Admin Notes: {c.admin_notes}</div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {c.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleOpenStatusModal(c, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve Account
                      </button>
                      <button
                        onClick={() => handleOpenStatusModal(c, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject with Reason
                      </button>
                    </>
                  )}

                  {c.status === 'approved' && (
                    <button
                      onClick={() => handleOpenStatusModal(c, 'suspended')}
                      className="px-3 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Suspend Account
                    </button>
                  )}

                  {c.status === 'suspended' && (
                    <button
                      onClick={() => handleOpenStatusModal(c, 'approved')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition-colors"
                    >
                      Reactivate Account
                    </button>
                  )}
                </div>

                <button
                  onClick={() => handleOpenSettingsModal(c)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" /> Configure Limits & Commission
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Account Status Modal */}
      {modalType === 'status' && selectedClient && (
        <Modal
          isOpen={true}
          onClose={() => setModalType(null)}
          title={`Update Status: ${selectedClient.company_name}`}
          subtitle={`Current Status: ${selectedClient.status.toUpperCase()}`}
        >
          <form onSubmit={handleSaveStatus} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Target Account Status</label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="approved">Approved (Full portal & bidding access)</option>
                <option value="rejected">Rejected (Deny registration)</option>
                <option value="suspended">Suspended (Invalidate sessions immediately)</option>
                <option value="pending">Pending Review</option>
              </select>
            </div>

            {targetStatus === 'rejected' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Rejection Reason (Dispatched to client) *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Invalid trade certificate or reference letter could not be authenticated..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Internal Administrative Notes (Private)
              </label>
              <textarea
                rows={2}
                placeholder="KYC reviewer comments, bank credit checks..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdatingStatus}
                className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                {isUpdatingStatus ? 'Saving...' : 'Confirm Status Update'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Account Settings Modal */}
      {modalType === 'settings' && selectedClient && (
        <Modal
          isOpen={true}
          onClose={() => setModalType(null)}
          title={`Bidding Rules: ${selectedClient.company_name}`}
          subtitle="Configure deposit thresholds and customized commission"
        >
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Required Security Deposit Hold Threshold (JPY) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="50000"
                value={requiredDepositJpy}
                onChange={(e) => setRequiredDepositJpy(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
              />
              <span className="text-[11px] text-slate-500 font-mono mt-1 block">
                Standard baseline: ¥100,000. Higher volume clients may be assigned ¥300,000 or ¥500,000.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Custom Export Commission per Won Vehicle (JPY, Optional)
              </label>
              <input
                type="number"
                placeholder="Leave blank to use default ¥85,000"
                value={customCommissionJpy}
                onChange={(e) => setCustomCommissionJpy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Internal Notes</label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdatingSettings}
                className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                {isUpdatingSettings ? 'Saving...' : 'Update Settings'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
