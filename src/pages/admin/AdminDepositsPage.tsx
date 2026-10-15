import React, { useState, useEffect } from 'react';
import { DepositTransaction } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Wallet,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Building,
  Upload,
  AlertCircle,
  Download
} from 'lucide-react';

export const AdminDepositsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<DepositTransaction[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Manual transaction modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [type, setType] = useState<'deposit_received' | 'adjustment' | 'refund'>('deposit_received');
  const [amountJpy, setAmountJpy] = useState<number>(500000);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchLedger = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') queryParams.set('status', statusFilter);

      const [txData, clientsData] = await Promise.all([
        apiRequest<{ transactions: DepositTransaction[] }>(`/api/deposits?${queryParams.toString()}`),
        apiRequest<any[]>('/api/admin/clients')
      ]);

      setTransactions(txData.transactions || []);
      setClients(clientsData || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load deposit ledger.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, [statusFilter]);

  const handleVerify = async (id: string, status: 'verified' | 'rejected') => {
    const reason = status === 'rejected' ? prompt('Enter rejection reason:') : null;
    if (status === 'rejected' && reason === null) return;

    try {
      await apiRequest(`/api/deposits/${id}/verify`, {
        method: 'POST',
        body: { status, adminNotes: reason }
      });
      await fetchLedger();
    } catch (err: any) {
      alert(err.message || 'Verification failed');
    }
  };

  const handleRecordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) {
      alert('Please select a client.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest('/api/deposits/admin-record', {
        method: 'POST',
        body: {
          clientId: selectedClientId,
          type,
          amountJpy: Number(amountJpy),
          referenceNumber,
          notes
        }
      });
      setIsRecordModalOpen(false);
      setReferenceNumber('');
      setNotes('');
      await fetchLedger();
    } catch (err: any) {
      alert(err.message || 'Failed to record transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-amber-500" />
            Client Deposit Ledgers & Remittance Verification
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative financial record. Verify international SWIFT receipts, apply ledger credits, or record authorized refunds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Transactions</option>
            <option value="pending_verification">Pending Bank Clearance</option>
            <option value="verified">Verified & Credited</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            onClick={() => setIsRecordModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
          >
            <PlusCircle className="w-4 h-4" /> Record Verified Wire
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading ledger database...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : transactions.length === 0 ? (
        <EmptyState
          title="No Deposit Ledger Records"
          description="There are no deposit receipts or ledger entries matching the current filter."
          badge="ZERO TRANSACTIONS"
        />
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Client & Company</th>
                  <th className="px-5 py-3.5">Reference & ID</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount (JPY)</th>
                  <th className="px-5 py-3.5">Recorded Date</th>
                  <th className="px-5 py-3.5 text-right">Verification Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {transactions.map((t) => {
                  const isCredit = t.amount_jpy > 0;

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold font-sans text-slate-100">{t.client_company}</div>
                        <div className="text-[10px] text-slate-400">{t.client_name} ({t.client_email})</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-200">{t.reference_number}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{t.id}</div>
                      </td>
                      <td className="px-5 py-4 capitalize text-slate-300">{t.type.replace('_', ' ')}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-sm">
                        <span className={isCredit ? 'text-emerald-400' : 'text-rose-400'}>
                          {isCredit ? '+' : ''}¥{t.amount_jpy.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-400">
                        {new Date(t.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {t.status === 'pending_verification' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleVerify(t.id, 'verified')}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-[11px] transition-colors"
                            >
                              Verify & Credit
                            </button>
                            <button
                              onClick={() => handleVerify(t.id, 'rejected')}
                              className="px-2.5 py-1 rounded bg-rose-950 border border-rose-800 text-rose-300 text-[11px] hover:bg-rose-900 transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500">
                            {t.verified_at ? `Verified ${new Date(t.verified_at).toLocaleDateString()}` : 'Settled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Admin Transaction Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record Audited Ledger Movement"
        subtitle="Credit verified bank transfer, debit refund, or post adjustment"
      >
        <form onSubmit={handleRecordTransaction} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Select Client Account *</label>
            <select
              required
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Select Client Dealership --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name} ({c.full_name} - {c.country})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Transaction Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="deposit_received">Deposit Received (+ Credit)</option>
                <option value="adjustment">Manual Adjustment (+/-)</option>
                <option value="refund">Approved Refund (- Debit)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Amount in JPY *</label>
              <input
                type="number"
                required
                step="10000"
                value={amountJpy}
                onChange={(e) => setAmountJpy(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Reference / SWIFT Remittance # *</label>
            <input
              type="text"
              required
              placeholder="e.g. SWIFT-MUFG-99021"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Administrative Notes / Reason</label>
            <textarea
              rows={2}
              placeholder="e.g. Cleared via MUFG Tokyo main branch wire..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsRecordModalOpen(false)}
              className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider"
            >
              {isSubmitting ? 'Posting to Ledger...' : 'Post Verified Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
