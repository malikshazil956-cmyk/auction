import React, { useState, useEffect } from 'react';
import { BidRequest } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Gavel,
  Lock,
  CheckCircle2,
  XCircle,
  Trophy,
  AlertCircle,
  Building,
  Clock,
  ArrowRight
} from 'lucide-react';

export const AdminBidsPage: React.FC = () => {
  const [bids, setBids] = useState<BidRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  // Action Modals
  const [selectedBid, setSelectedBid] = useState<BidRequest | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'place_bid' | 'record_result' | null>(null);

  // Form states
  const [authorizedCeilingJpy, setAuthorizedCeilingJpy] = useState<number>(0);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [actualBidPlacedJpy, setActualBidPlacedJpy] = useState<number>(0);
  const [outcome, setOutcome] = useState<'won' | 'lost'>('won');
  const [hammerPriceJpy, setHammerPriceJpy] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchBids = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') queryParams.set('status', statusFilter);

      const data = await apiRequest<BidRequest[]>(`/api/bids?${queryParams.toString()}`);
      setBids(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load bid requests.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBids();
  }, [statusFilter]);

  const handleOpenAction = (bid: BidRequest, type: 'approve' | 'reject' | 'place_bid' | 'record_result') => {
    setSelectedBid(bid);
    setActionType(type);
    setActionError(null);
    setAuthorizedCeilingJpy(bid.max_bid_jpy);
    setActualBidPlacedJpy(bid.actual_bid_placed_jpy || bid.max_bid_jpy);
    setHammerPriceJpy(bid.hammer_price_jpy || bid.max_bid_jpy);
    setRejectionReason('');
    setOutcome('won');
  };

  const handleLockBid = async (bidId: string) => {
    if (!confirm('Lock this bid request for live hall execution? Once locked, the client cannot cancel.')) return;
    try {
      await apiRequest(`/api/bids/${bidId}/lock`, { method: 'POST' });
      await fetchBids();
    } catch (err: any) {
      alert(err.message || 'Failed to lock bid request');
    }
  };

  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBid || !actionType) return;

    setIsSubmitting(true);
    setActionError(null);

    try {
      if (actionType === 'approve') {
        await apiRequest(`/api/bids/${selectedBid.id}/approve`, {
          method: 'POST',
          body: { authorizedMaxBidJpy: authorizedCeilingJpy }
        });
      } else if (actionType === 'reject') {
        await apiRequest(`/api/bids/${selectedBid.id}/reject`, {
          method: 'POST',
          body: { rejectionReason }
        });
      } else if (actionType === 'place_bid') {
        await apiRequest(`/api/bids/${selectedBid.id}/record-bid-placed`, {
          method: 'POST',
          body: { actualBidPlacedJpy }
        });
      } else if (actionType === 'record_result') {
        await apiRequest(`/api/bids/${selectedBid.id}/record-result`, {
          method: 'POST',
          body: {
            outcome,
            hammerPriceJpy: outcome === 'won' ? hammerPriceJpy : undefined
          }
        });
      }

      setActionType(null);
      setSelectedBid(null);
      await fetchBids();
    } catch (err: any) {
      setActionError(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Gavel className="w-6 h-6 text-amber-500" />
            Live Auction Bidding Desk
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authorize ceilings, execute hall bids via Japanese memberships, and record official hammer price results.
          </p>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Request Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="locked">Locked for Execution</option>
            <option value="bid_placed">Bid Placed at Auction</option>
            <option value="won">Won Lots</option>
            <option value="lost">Lost / Outbid</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading auction desk queue...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : bids.length === 0 ? (
        <EmptyState
          title="No Bid Requests in Queue"
          description="There are currently no dealer bid authorizations matching this status filter."
          badge="ZERO QUEUED BIDS"
        />
      ) : (
        <div className="space-y-4">
          {bids.map((b) => (
            <div
              key={b.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors shadow-xl space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-mono font-bold text-amber-400">
                      Lot #{b.lot_number} &bull; {b.auction_house}
                    </span>
                    <StatusBadge status={b.status} />
                    <span className="text-xs font-mono text-slate-400 font-semibold">
                      Client: {b.client_company} ({b.client_name})
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-100 mt-1">
                    {b.year} {b.make} {b.model}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    Auction Date: {b.auction_date} &bull; Request ID: {b.id}
                  </div>
                </div>

                <div className="flex items-center gap-6 font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Authorized Ceiling</span>
                    <span className="text-base font-bold text-slate-100">¥{b.max_bid_jpy.toLocaleString()}</span>
                  </div>
                  <div className="border-l border-slate-800 pl-4">
                    <span className="text-[10px] text-amber-500 uppercase block">Deposit Hold</span>
                    <span className="text-sm font-bold text-amber-400">¥{b.deposit_hold_amount_jpy.toLocaleString()}</span>
                  </div>
                  {b.actual_bid_placed_jpy && (
                    <div className="border-l border-slate-800 pl-4">
                      <span className="text-[10px] text-indigo-400 uppercase block">Bid Placed</span>
                      <span className="text-sm font-bold text-indigo-300">¥{b.actual_bid_placed_jpy.toLocaleString()}</span>
                    </div>
                  )}
                  {b.hammer_price_jpy && (
                    <div className="border-l border-slate-800 pl-4">
                      <span className="text-[10px] text-emerald-400 uppercase block">Final Hammer</span>
                      <span className="text-base font-extrabold text-emerald-400">¥{b.hammer_price_jpy.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>

              {b.client_notes && (
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300">
                  <span className="font-semibold text-amber-400">Client Bidding Instructions:</span> {b.client_notes}
                </div>
              )}

              {/* Action buttons bar */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {b.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleOpenAction(b, 'approve')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve Ceiling
                      </button>
                      <button
                        onClick={() => handleOpenAction(b, 'reject')}
                        className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject Request
                      </button>
                    </>
                  )}

                  {b.status === 'approved' && (
                    <button
                      onClick={() => handleLockBid(b.id)}
                      className="px-3 py-1.5 rounded-lg bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" /> Lock Before Live Execution
                    </button>
                  )}

                  {(b.status === 'locked' || b.status === 'approved') && (
                    <button
                      onClick={() => handleOpenAction(b, 'place_bid')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800 text-indigo-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Gavel className="w-3.5 h-3.5" /> Record Actual Bid Placed
                    </button>
                  )}

                  {(b.status === 'locked' || b.status === 'bid_placed' || b.status === 'approved') && (
                    <button
                      onClick={() => handleOpenAction(b, 'record_result')}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
                    >
                      <Trophy className="w-3.5 h-3.5" /> Record Auction Outcome (Won/Lost)
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Dialog Modal */}
      {actionType && selectedBid && (
        <Modal
          isOpen={true}
          onClose={() => setActionType(null)}
          title={`Bidding Action: Lot #${selectedBid.lot_number}`}
          subtitle={`${selectedBid.year} ${selectedBid.make} ${selectedBid.model} (${selectedBid.client_company})`}
        >
          <form onSubmit={handleExecuteAction} className="space-y-4">
            {actionError && (
              <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
                {actionError}
              </div>
            )}

            {actionType === 'approve' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Confirm Authorized Maximum Ceiling (JPY)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={authorizedCeilingJpy}
                  onChange={(e) => setAuthorizedCeilingJpy(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono font-bold"
                />
              </div>
            )}

            {actionType === 'reject' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Rejection Reason (Dispatched to client & recorded in audit log) *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Starting price increased; auction house flagged structural rust..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>
            )}

            {actionType === 'place_bid' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Actual Amount Placed in Auction Hall (JPY) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={actualBidPlacedJpy}
                  onChange={(e) => setActualBidPlacedJpy(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono font-bold"
                />
              </div>
            )}

            {actionType === 'record_result' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Auction Outcome *
                  </label>
                  <select
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="won">WON - Purchased vehicle for client</option>
                    <option value="lost">LOST - Outbid by another auction bidder</option>
                  </select>
                </div>

                {outcome === 'won' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Final Japanese Auction Hammer Price (JPY) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={hammerPriceJpy}
                      onChange={(e) => setHammerPriceJpy(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono font-bold"
                    />
                    <span className="text-[11px] text-slate-500 font-mono mt-1 block">
                      Recording won lot updates vehicle status to 'ended', stores sold price, and readies export invoice generation.
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                {isSubmitting ? 'Recording...' : 'Submit Action'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
