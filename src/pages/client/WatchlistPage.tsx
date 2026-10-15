import React, { useState, useEffect } from 'react';
import { AuctionLot } from '../../types';
import { apiRequest } from '../../api/client';
import { Countdown } from '../../components/Countdown';
import { EmptyState } from '../../components/EmptyState';
import { Bookmark, Trash2, ArrowRight, Car } from 'lucide-react';

interface WatchlistPageProps {
  onSelectLot: (lotId: string) => void;
  onNavigateToInventory: () => void;
}

export const WatchlistPage: React.FC<WatchlistPageProps> = ({ onSelectLot, onNavigateToInventory }) => {
  const [lots, setLots] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWatchlist = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest<any[]>('/api/watchlist');
      setLots(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load watchlist.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const handleRemove = async (lotId: string) => {
    try {
      await apiRequest('/api/watchlist/toggle', {
        method: 'POST',
        body: { lotId }
      });
      setLots(prev => prev.filter(l => l.id !== lotId));
    } catch (err: any) {
      alert(err.message || 'Failed to remove lot');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Bookmark className="w-6 h-6 text-amber-500 fill-amber-500/20" />
            Watchlist & Saved Lots
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Bookmarked Japanese auction vehicles. Track closing countdowns and inspection grades.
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
          <p className="text-xs text-slate-400 font-mono">Loading saved lots...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : lots.length === 0 ? (
        <EmptyState
          title="Your Watchlist is Empty"
          description="Bookmark vehicles from the live inventory catalog to track their closing countdowns and prepare your bid authorizations."
          badge="ZERO WATCHLISTED VEHICLES"
          actionText="Browse Active Auction Lots"
          onAction={onNavigateToInventory}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {lots.map((lot) => {
            const thumbnail = lot.photos && lot.photos.length > 0 ? lot.photos[0] : null;

            return (
              <div
                key={lot.id}
                className="group flex flex-col rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 overflow-hidden shadow-lg transition-all"
              >
                <div
                  onClick={() => onSelectLot(lot.id)}
                  className="cursor-pointer relative aspect-video bg-slate-950 overflow-hidden flex items-center justify-center"
                >
                  {thumbnail ? (
                    <img src={thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <Car className="w-8 h-8 text-slate-700" />
                  )}
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 rounded bg-slate-950/90 text-amber-400 border border-amber-500/40 text-[10px] font-mono font-bold">
                      Lot #{lot.lot_number}
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-2">
                    <Countdown closingTimeIso={lot.auction_closing_time} />
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3
                      onClick={() => onSelectLot(lot.id)}
                      className="text-sm font-bold text-slate-100 hover:text-amber-400 cursor-pointer transition-colors line-clamp-1"
                    >
                      {lot.year} {lot.make} {lot.model}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {lot.auction_house} &bull; Gr. {lot.grade} &bull; {lot.mileage_km?.toLocaleString()} km
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <div className="font-mono text-xs">
                      <span className="text-[10px] text-slate-500 uppercase block">Starting</span>
                      <span className="font-bold text-slate-200">¥{lot.starting_price_jpy?.toLocaleString()}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleRemove(lot.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                        title="Remove from watchlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onSelectLot(lot.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                        title="View details"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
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
