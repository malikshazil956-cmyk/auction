import React, { useState, useEffect } from 'react';
import { BidRequest } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Trophy, FileText, Ship, ArrowRight, Car } from 'lucide-react';

interface WonVehiclesPageProps {
  onSelectLot: (lotId: string) => void;
  onNavigateToInvoices: () => void;
  onNavigateToShipments: () => void;
  onNavigateToInventory: () => void;
}

export const WonVehiclesPage: React.FC<WonVehiclesPageProps> = ({
  onSelectLot,
  onNavigateToInvoices,
  onNavigateToShipments,
  onNavigateToInventory
}) => {
  const [wonBids, setWonBids] = useState<BidRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchWon() {
      setIsLoading(true);
      try {
        const data = await apiRequest<BidRequest[]>('/api/bids?status=won');
        setWonBids(data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch won vehicles.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchWon();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Trophy className="w-6 h-6 text-emerald-400" />
            Purchased & Won Vehicles
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Confirmed auction purchases executed through Japanese hall memberships. Invoicing and maritime logistics track below.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading won vehicle records...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : wonBids.length === 0 ? (
        <EmptyState
          title="No Won Vehicles Recorded"
          description="You currently have no successful auction purchases. When your authorized bid request wins at an auction hall, the lot and final hammer price will appear here along with your itemized export invoice and shipping schedule."
          badge="ZERO WON VEHICLES"
          actionText="Browse Active Lots"
          onAction={onNavigateToInventory}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wonBids.map((bid) => (
            <div
              key={bid.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 transition-all shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-amber-400">
                  Lot #{bid.lot_number} &bull; {bid.auction_house}
                </span>
                <StatusBadge status="won" />
              </div>

              <div>
                <h3
                  onClick={() => onSelectLot(bid.lot_id)}
                  className="text-base font-bold text-slate-100 hover:text-amber-400 cursor-pointer transition-colors"
                >
                  {bid.year} {bid.make} {bid.model}
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Won on: {bid.result_recorded_at ? new Date(bid.result_recorded_at).toLocaleDateString() : 'Confirmed'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1 font-mono text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Final Hammer Price:</span>
                  <span className="text-emerald-400 font-bold text-sm">
                    ¥{bid.hammer_price_jpy?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 text-[10px]">
                  <span>Your Authorized Ceiling:</span>
                  <span>¥{bid.max_bid_jpy.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={onNavigateToInvoices}
                  className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> View Invoice
                </button>
                <button
                  onClick={onNavigateToShipments}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-950/70 hover:bg-emerald-950 border border-emerald-800/80 text-emerald-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <Ship className="w-3.5 h-3.5" /> Track Shipping
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
