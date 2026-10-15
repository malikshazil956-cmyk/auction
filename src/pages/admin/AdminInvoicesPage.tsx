import React, { useState, useEffect } from 'react';
import { Invoice, BidRequest } from '../../types';
import { apiRequest, getStoredToken } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  FileText,
  PlusCircle,
  Download,
  CheckCircle2,
  AlertCircle,
  Ship,
  Printer
} from 'lucide-react';

export const AdminInvoicesPage: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [wonBidsWithoutInvoice, setWonBidsWithoutInvoice] = useState<BidRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Generate Invoice Modal
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedBidId, setSelectedBidId] = useState('');
  const [destinationPort, setDestinationPort] = useState('Yokohama');
  const [shippingType, setShippingType] = useState<'RORO' | 'Container'>('RORO');
  const [dueDateDays, setDueDateDays] = useState(5);
  const [applyDepositJpy, setApplyDepositJpy] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') queryParams.set('status', statusFilter);

      const [invData, bidsData] = await Promise.all([
        apiRequest<Invoice[]>(`/api/invoices?${queryParams.toString()}`),
        apiRequest<BidRequest[]>('/api/bids?status=won')
      ]);

      setInvoices(invData || []);

      // Filter won bids that don't yet have an invoice
      const invoicedBidIds = new Set((invData || []).map(i => i.bid_request_id).filter(Boolean));
      const unInvoiced = (bidsData || []).filter(b => !invoicedBidIds.has(b.id));
      setWonBidsWithoutInvoice(unInvoiced);
    } catch (err: any) {
      setError(err.message || 'Failed to load invoices.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleUpdateStatus = async (invoiceId: string, status: string) => {
    try {
      await apiRequest(`/api/invoices/${invoiceId}/status`, {
        method: 'POST',
        body: { status }
      });
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to update invoice status');
    }
  };

  const handleExportCsv = () => {
    const token = getStoredToken();
    fetch('/api/invoices/export/csv', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('CSV export failed');
        return res.blob();
      })
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      })
      .catch(err => alert(err.message));
  };

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBidId) {
      setGenerateError('Please select a won vehicle lot.');
      return;
    }

    setIsGenerating(true);
    setGenerateError(null);

    try {
      await apiRequest('/api/invoices/generate', {
        method: 'POST',
        body: {
          bidRequestId: selectedBidId,
          destinationPort,
          shippingType,
          dueDateDays,
          applyDepositJpy: applyDepositJpy ? Number(applyDepositJpy) : undefined
        }
      });
      setIsGenerateModalOpen(false);
      setSelectedBidId('');
      await fetchData();
    } catch (err: any) {
      setGenerateError(err.message || 'Invoice generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-amber-500" />
            Export Invoice Administration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Issue itemized commercial invoices with snapshot preservation and formula-safe CSV export.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>

          <button
            onClick={() => {
              setGenerateError(null);
              setIsGenerateModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
          >
            <PlusCircle className="w-4 h-4" /> Generate Invoice ({wonBidsWithoutInvoice.length} Won Lots Ready)
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading billing records...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : invoices.length === 0 ? (
        <EmptyState
          title="No Invoices Issued Yet"
          description="There are no active or historical invoices recorded. When vehicles are won, click 'Generate Invoice' to freeze tariffs and issue statements."
          badge="ZERO INVOICES"
          actionText={wonBidsWithoutInvoice.length > 0 ? "Generate Invoice for Won Lot" : undefined}
          onAction={() => setIsGenerateModalOpen(true)}
        />
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Client & Company</th>
                  <th className="px-5 py-3.5">Vehicle Lot</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Subtotal</th>
                  <th className="px-5 py-3.5 text-right">Deposit Applied</th>
                  <th className="px-5 py-3.5 text-right">Amount Due</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-4 font-bold text-amber-400">{inv.invoice_number}</td>
                    <td className="px-5 py-4 font-sans font-bold text-slate-200">
                      {inv.client_company}
                      <span className="block text-[10px] text-slate-400 font-normal font-mono">{inv.client_name}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-slate-100 font-sans font-semibold">{inv.year} {inv.make} {inv.model}</div>
                      <div className="text-[10px] text-slate-500">Lot #{inv.lot_number || 'N/A'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-5 py-4 text-right text-slate-300">
                      ¥{inv.subtotal_jpy.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-right text-emerald-400">
                      {inv.deposit_applied_jpy > 0 ? `-¥${inv.deposit_applied_jpy.toLocaleString()}` : '-'}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-sm text-slate-100">
                      ¥{inv.amount_due_jpy.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-slate-400">{inv.due_date}</td>
                    <td className="px-5 py-4 text-right">
                      <select
                        value={inv.status}
                        onChange={(e) => handleUpdateStatus(inv.id, e.target.value)}
                        className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-200 text-[11px]"
                      >
                        <option value="issued">Issued</option>
                        <option value="paid">Paid in Full</option>
                        <option value="partially_paid">Partially Paid</option>
                        <option value="overdue">Overdue</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate Invoice Modal */}
      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title="Generate Official Export Invoice"
        subtitle="Snapshot tariffs, apply available client deposit and schedule vessel tracking"
      >
        <form onSubmit={handleGenerateInvoice} className="space-y-4">
          {generateError && (
            <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
              {generateError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Select Won Vehicle *
            </label>
            <select
              required
              value={selectedBidId}
              onChange={(e) => setSelectedBidId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Select Won Lot --</option>
              {wonBidsWithoutInvoice.map((b) => (
                <option key={b.id} value={b.id}>
                  Lot #{b.lot_number} - {b.year} {b.make} {b.model} (Hammer: ¥{b.hammer_price_jpy?.toLocaleString()} - {b.client_company})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Departure Port</label>
              <select
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="Yokohama">Port of Yokohama</option>
                <option value="Kobe">Port of Kobe</option>
                <option value="Nagoya">Port of Nagoya</option>
                <option value="Moji">Port of Moji</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Shipping Mode</label>
              <select
                value={shippingType}
                onChange={(e) => setShippingType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="RORO">RORO Pure Car Carrier</option>
                <option value="Container">40ft / 20ft Container</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Due In (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={dueDateDays}
                onChange={(e) => setDueDateDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Apply Deposit Override (JPY)
              </label>
              <input
                type="number"
                placeholder="Leave blank to use reserved hold"
                value={applyDepositJpy}
                onChange={(e) => setApplyDepositJpy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsGenerateModalOpen(false)}
              className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider"
            >
              {isGenerating ? 'Freezing Tariffs & Generating...' : 'Issue Invoice & Book Shipment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
