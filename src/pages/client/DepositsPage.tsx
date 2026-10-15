import React, { useState, useEffect } from 'react';
import { DepositTransaction, ClientBalance } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Wallet,
  Building,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  CreditCard
} from 'lucide-react';

export const DepositsPage: React.FC = () => {
  const [balance, setBalance] = useState<ClientBalance | null>(null);
  const [transactions, setTransactions] = useState<DepositTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New deposit modal
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [amountJpy, setAmountJpy] = useState<number>(500000);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchLedger = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ balance: ClientBalance; transactions: DepositTransaction[] }>('/api/deposits');
      setBalance(data.balance);
      setTransactions(data.transactions);
    } catch (err: any) {
      setError(err.message || 'Failed to load deposit ledger.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!amountJpy || amountJpy <= 0) {
      setSubmitError('Please enter a valid deposit amount in JPY.');
      return;
    }
    if (!referenceNumber.trim()) {
      setSubmitError('Bank wire reference number is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('amountJpy', String(amountJpy));
      formData.append('referenceNumber', referenceNumber.trim());
      if (notes) formData.append('notes', notes.trim());
      if (proofFile) formData.append('transfer_proof', proofFile);

      await apiRequest('/api/deposits/submit-transfer', {
        method: 'POST',
        body: formData,
        isFormData: true
      });

      setIsDepositModalOpen(false);
      setReferenceNumber('');
      setNotes('');
      setProofFile(null);
      await fetchLedger();
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to submit remittance notification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-amber-500" />
            Deposit Ledger & Bidding Balance
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative double-entry ledger. Available balance governs live auction bidding authorizations.
          </p>
        </div>

        <button
          onClick={() => {
            setSubmitError(null);
            setIsDepositModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
        >
          <Building className="w-4 h-4" /> Notify Bank Remittance
        </button>
      </div>

      {/* Balance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Available Balance */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Available For Bidding</span>
          <div className="text-2xl font-black font-mono text-emerald-400">
            ¥{(balance?.availableBalanceJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 block">
            Net of active holds and pending requests
          </span>
        </div>

        {/* Verified Balance */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Verified Deposits Total</span>
          <div className="text-2xl font-black font-mono text-slate-100">
            ¥{(balance?.verifiedBalanceJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 block">
            Confirmed banking receipts in Japan
          </span>
        </div>

        {/* Active Holds */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-amber-500">Active Bid Holds</span>
          <div className="text-2xl font-black font-mono text-amber-400">
            ¥{(balance?.activeHoldsJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 block">
            Reserved across pending and active bids
          </span>
        </div>

        {/* Pending Verification */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Pending Wire Receipts</span>
          <div className="text-2xl font-black font-mono text-slate-400">
            ¥{(balance?.pendingDepositsJpy || 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 block">
            Awaiting Japanese bank clearance
          </span>
        </div>
      </div>

      {/* Online Gateway Honest Notice */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3 text-xs text-slate-400">
        <CreditCard className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold text-slate-300 font-mono text-[11px]">Online Payment Gateway Integration Status: Not Configured</span>
          <p className="text-[11px] leading-relaxed">
            In compliance with Japanese AML requirements for vehicle exports, all customer deposits are verified via direct international bank telegraphic transfer (SWIFT/TT). Credit card gateways are disabled until corporate gateway secrets are integrated.
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-100">Transaction History</h2>

        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-400 font-mono">Loading transaction ledger...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
            {error}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No Ledger Transactions Recorded"
            description="Your deposit ledger is empty. Submit a notification when wiring funds to Tokyo Global Motor Export to have your bidding limit credited upon bank confirmation."
            badge="ZERO LEDGER TRANSACTIONS"
            actionText="Notify Bank Remittance"
            onAction={() => setIsDepositModalOpen(true)}
          />
        ) : (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Transaction ID & Ref</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Amount (JPY)</th>
                    <th className="px-5 py-3.5">Recorded Date</th>
                    <th className="px-5 py-3.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {transactions.map((tx) => {
                    const isCredit = tx.amount_jpy > 0;

                    return (
                      <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-bold text-slate-100">{tx.reference_number}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{tx.id}</div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="capitalize text-slate-300">
                            {tx.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={tx.status} />
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-sm">
                          <span className={isCredit ? 'text-emerald-400' : 'text-rose-400'}>
                            {isCredit ? '+' : ''}¥{tx.amount_jpy.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-400">
                          {new Date(tx.created_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-4 text-slate-400 font-sans text-xs max-w-xs truncate">
                          {tx.notes || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Submit Remittance Modal */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Notify Bank Telegraphic Transfer"
        subtitle="Remittance notice for Tokyo Global Motor Export banking desk"
      >
        <form onSubmit={handleDepositSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
              {submitError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Transfer Amount in Japanese Yen (JPY) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono font-bold text-sm">¥</span>
              <input
                type="number"
                required
                min="10000"
                step="10000"
                value={amountJpy || ''}
                onChange={(e) => setAmountJpy(Number(e.target.value))}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm font-mono font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Bank Wire Reference / TT Number *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. TT-20261014-998821"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Attach Bank Wire Confirmation Slip (Optional, PDF / Image)
            </label>
            <div className="border border-dashed border-slate-800 rounded-lg p-3 bg-slate-950 text-center">
              <input
                type="file"
                id="transfer_proof_input"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <label
                htmlFor="transfer_proof_input"
                className="cursor-pointer flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-amber-400 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {proofFile ? proofFile.name : 'Select bank receipt document'}
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Remittance Notes</label>
            <textarea
              rows={2}
              placeholder="Remitting bank name, originating currency or special remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsDepositModalOpen(false)}
              className="flex-1 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
            >
              {isSubmitting ? 'Recording Remittance...' : 'Submit Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
