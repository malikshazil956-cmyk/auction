import React, { useState, useEffect } from 'react';
import { BidRequest } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Countdown } from '../../components/Countdown';
import {
  Gavel,
  Clock,
  Car,
  AlertCircle,
  XCircle,
  CheckCircle2,
  Lock,
  ArrowRight
} from 'lucide-react';

interface BidRequestsPageProps {
  onSelectLot: (lotId: string) => void;
  onNavigateToInventory: () => void;
}

export const BidRequestsPage: React.FC<BidRequestsPageProps> = ({ onSelectLot, onNavigateToInventory }) => {
  const [bids, setBids] = useState<BidRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchBids = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<BidRequest[]>('/api/bids');
      setBids(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch bid requests.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBids();
  }, []);

  const handleCancelBid = async (bidId: string) => {
    if (!confirm('Are you sure you wish to cancel this bid request? Any reserved deposit hold will be released immediately.')) {
      return;
    }
    setCancellingId(bidId);
    try {
      await apiRequest(`/api/bids/${bidId}/cancel`, { method: 'POST' });
      await fetchBids();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel request');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Gavel className="w-6 h-6 text-amber-500" />
            My Auction Bid Requests
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track authorized bidding ceilings, live auction desk execution, and official hammer price results.
          </p>
        </div>

        <button
          onClick={onNavigateToInventory}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors"
        >
          <Car className="w-4 h-4" /> Browse Active Lots
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading bid authorizations...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      ) : bids.length === 0 ? (
        <EmptyState
          title="No Active or Past Bid Requests"
          description="You have not submitted any bid authorizations yet. Browse active vehicle inventory and submit a bid ceiling to authorize our Tokyo bidding desk to bid on your behalf."
          badge="NO BID REQUESTS RECORDED"
          actionText="Browse Active Auction Lots"
          onAction={onNavigateToInventory}
        />
      ) : (
        <div className="space-y-4">
          {bids.map((bid) => {
            const isCancellable = bid.status === 'pending' || bid.status === 'approved';

            return (
              <div
                key={bid.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors shadow-lg space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center font-bold text-amber-400 shrink-0">
                      <Gavel className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-amber-400">
                          Lot #{bid.lot_number || 'N/A'}
                        </span>
                        <span className="text-xs text-slate-400">({bid.auction_house})</span>
                        <StatusBadge status={bid.status} />
                      </div>
                      <h3
                        onClick={() => onSelectLot(bid.lot_id)}
                        className="text-base font-bold text-slate-100 hover:text-amber-400 cursor-pointer transition-colors mt-0.5"
                      >
                        {bid.year} {bid.make} {bid.model}
                      </h3>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Request ID: {bid.id} &bull; Submitted: {new Date(bid.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Financial amounts */}
                  <div className="flex items-center gap-6 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block">Max Ceiling</span>
                      <span className="text-sm font-bold text-slate-100">¥{bid.max_bid_jpy.toLocaleString()}</span>
                    </div>

                    {bid.deposit_hold_amount_jpy > 0 && (
                      <div className="border-l border-slate-800 pl-4">
                        <span className="text-[10px] text-amber-500 uppercase block">Deposit Held</span>
                        <span className="text-sm font-bold text-amber-400">¥{bid.deposit_hold_amount_jpy.toLocaleString()}</span>
                      </div>
                    )}

                    {bid.actual_bid_placed_jpy && (
                      <div className="border-l border-slate-800 pl-4">
                        <span className="text-[10px] text-indigo-400 uppercase block">Actual Bid Placed</span>
                        <span className="text-sm font-bold text-indigo-300">¥{bid.actual_bid_placed_jpy.toLocaleString()}</span>
                      </div>
                    )}

                    {bid.hammer_price_jpy && (
                      <div className="border-l border-slate-800 pl-4">
                        <span className="text-[10px] text-emerald-400 uppercase block">Hammer Price</span>
                        <span className="text-base font-extrabold text-emerald-400">¥{bid.hammer_price_jpy.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* State timeline and actions */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
                    {bid.approved_at && (
                      <span className="flex items-center gap-1 text-blue-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved by Desk
                      </span>
                    )}
                    {bid.locked_at && (
                      <span className="flex items-center gap-1 text-purple-400">
                        <Lock className="w-3.5 h-3.5" /> Locked for Execution
                      </span>
                    )}
                    {bid.rejection_reason && (
                      <span className="text-rose-400 font-sans">
                        Rejection Reason: {bid.rejection_reason}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isCancellable && (
                      <button
                        onClick={() => handleCancelBid(bid.id)}
                        disabled={cancellingId === bid.id}
                        className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-950 border border-rose-800 text-rose-300 text-xs font-semibold transition-colors"
                      >
                        {cancellingId === bid.id ? 'Releasing Hold...' : 'Cancel Request'}
                      </button>
                    )}

                    <button
                      onClick={() => onSelectLot(bid.lot_id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      View Lot Detail <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
