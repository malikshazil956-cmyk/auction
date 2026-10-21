import React, { useState, useEffect } from 'react';
import { AuctionLot, BidRequest } from '../../types';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Countdown } from '../../components/Countdown';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { SEOHead } from '../../components/SEOHead';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import {
  ArrowLeft,
  Gavel,
  ShieldCheck,
  Calendar,
  Clock,
  Car,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  FileText,
  TrendingUp,
  Image as ImageIcon,
  DollarSign,
  AlertTriangle
} from 'lucide-react';

interface LotDetailPageProps {
  lotId: string;
  onBack: () => void;
  onNavigateToBids: () => void;
}

export const LotDetailPage: React.FC<LotDetailPageProps> = ({ lotId, onBack, onNavigateToBids }) => {
  const { user, balance, refreshUser } = useAuth();
  const [lot, setLot] = useState<AuctionLot | null>(null);
  const [historicalStats, setHistoricalStats] = useState<any>(null);
  const [userBid, setUserBid] = useState<BidRequest | null>(null);
  const [isWatchlisted, setIsWatchlisted] = useState<boolean>(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Bid submission modal state
  const [isBidModalOpen, setIsBidModalOpen] = useState<boolean>(false);
  const [maxBidJpy, setMaxBidJpy] = useState<number>(0);
  const [targetPriceJpy, setTargetPriceJpy] = useState<string>('');
  const [clientNotes, setClientNotes] = useState<string>('');
  const [isSubmittingBid, setIsSubmittingBid] = useState<boolean>(false);
  const [bidError, setBidError] = useState<string | null>(null);

  const fetchLot = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{
        lot: AuctionLot;
        historicalStats: any;
        userBidRequest: BidRequest | null;
        isWatchlisted: boolean;
      }>(`/api/lots/${lotId}`);

      setLot(data.lot);
      setHistoricalStats(data.historicalStats);
      setUserBid(data.userBidRequest);
      setIsWatchlisted(data.isWatchlisted);
      if (data.lot.starting_price_jpy) {
        setMaxBidJpy(data.lot.starting_price_jpy);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load auction lot details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLot();
  }, [lotId]);

  const handleToggleWatchlist = async () => {
    try {
      const res = await apiRequest<{ saved: boolean }>('/api/watchlist/toggle', {
        method: 'POST',
        body: { lotId }
      });
      setIsWatchlisted(res.saved);
    } catch (err: any) {
      console.error('Watchlist toggle error:', err);
    }
  };

  const handleOpenBidModal = () => {
    setBidError(null);
    if (lot) {
      setMaxBidJpy(Math.max(maxBidJpy, lot.starting_price_jpy));
    }
    setIsBidModalOpen(true);
  };

  const handleSubmitBidRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBidError(null);

    if (!lot) return;
    if (maxBidJpy < lot.starting_price_jpy) {
      setBidError(`Maximum authorized bid cannot be less than starting price (¥${lot.starting_price_jpy.toLocaleString()}).`);
      return;
    }

    setIsSubmittingBid(true);
    try {
      await apiRequest('/api/bids/submit', {
        method: 'POST',
        body: {
          lotId: lot.id,
          maxBidJpy,
          targetPriceJpy: targetPriceJpy ? Number(targetPriceJpy) : null,
          clientNotes: clientNotes || null
        }
      });
      setIsBidModalOpen(false);
      await refreshUser();
      await fetchLot();
    } catch (err: any) {
      setBidError(err.message || 'Failed to submit bid request.');
    } finally {
      setIsSubmittingBid(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-slate-400 font-mono">Loading Japanese auction inspection report...</p>
      </div>
    );
  }

  if (error || !lot) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
          {error || 'Lot record not found.'}
        </div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Inventory
        </button>
      </div>
    );
  }

  const isAuctionEnded = lot.status !== 'active' || new Date(lot.auction_closing_time).getTime() <= Date.now();
  const requiredDeposit = user?.requiredDepositJpy || 100000;
  const isEligibleDeposit = (balance?.availableBalanceJpy || 0) >= requiredDeposit;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEOHead
        title={`${lot.year} ${lot.make} ${lot.model} (Lot #${lot.lot_number}, Grade ${lot.grade}) | Japan Auto Auction`}
        description={`Inspect this ${lot.year} ${lot.make} ${lot.model} (Chassis ${lot.chassis_code}) with ${lot.mileage_km.toLocaleString()} km and Grade ${lot.grade} at ${lot.auction_house}. Direct Japanese auction bidding and landed export cost.`}
        keywords={`${lot.make}, ${lot.model}, ${lot.year} ${lot.make} ${lot.model}, Lot ${lot.lot_number}, ${lot.chassis_code}, ${lot.auction_house}, Japanese vehicle auction`}
        canonicalPath={`/lot/${lot.id}`}
        ogImage={lot.photos && lot.photos.length > 0 ? lot.photos[0] : undefined}
        ogType="product"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': ['Vehicle', 'Product'],
            'name': `${lot.year} ${lot.make} ${lot.model}`,
            'description': `Grade ${lot.grade} ${lot.year} ${lot.make} ${lot.model} at ${lot.auction_house}.`,
            'image': lot.photos || [],
            'brand': { '@type': 'Brand', 'name': lot.make },
            'model': lot.model,
            'modelDate': String(lot.year),
            'vehicleIdentificationNumber': lot.chassis_code,
            'mileageFromOdometer': {
              '@type': 'QuantitativeValue',
              'value': lot.mileage_km,
              'unitCode': 'KMT'
            },
            'offers': {
              '@type': 'Offer',
              'price': lot.starting_price_jpy,
              'priceCurrency': 'JPY',
              'availability': lot.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              'itemCondition': 'https://schema.org/UsedCondition',
              'priceValidUntil': lot.auction_date
            }
          }
        ]}
      />
      {/* Visual Breadcrumb Navigation */}
      <Breadcrumbs
        items={[
          { label: 'Home', path: '/' },
          { label: 'Live Inventory', path: '/inventory', onClick: onBack },
          { label: `${lot.make}`, path: `/inventory?make=${lot.make}` },
          { label: `${lot.year} ${lot.make} ${lot.model} (Lot #${lot.lot_number})` }
        ]}
      />

      {/* Back button and quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-amber-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Inventory
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={handleToggleWatchlist}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isWatchlisted
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isWatchlisted ? 'fill-amber-400' : ''}`} />
            {isWatchlisted ? 'Watchlisted' : 'Add to Watchlist'}
          </button>

          {userBid && (
            <button
              onClick={onNavigateToBids}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-950/80 border border-blue-800 text-blue-300"
            >
              <Gavel className="w-3.5 h-3.5" />
              Active Bid Request: {userBid.status.toUpperCase()}
            </button>
          )}
        </div>
      </div>

      {/* Demo Vehicle Notice */}
      <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-300 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-black uppercase bg-amber-500 text-slate-950">
            DEMO PREVIEW VEHICLE
          </span>
          <span className="text-slate-300 text-[11px]">
            Realistic demo auction listing for layout and detail evaluation. Not an active commercial auction sale.
          </span>
        </div>
        <span className="text-[10px] font-mono text-amber-400 shrink-0 hidden sm:inline">
          Tokyo Global Auto Export Showcase
        </span>
      </div>

      {/* Hero Title & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded bg-slate-900 text-amber-400 border border-amber-500/40 text-xs font-mono font-bold tracking-wider">
              LOT #{lot.lot_number}
            </span>
            <span className="px-3 py-1 rounded bg-slate-900 text-slate-300 border border-slate-800 text-xs font-medium">
              {lot.auction_house}
            </span>
            <span className="px-3 py-1 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-700 text-xs font-mono font-bold">
              Grade {lot.grade}
            </span>
            <StatusBadge status={lot.status} />
          </div>

          <h1 className="text-3xl font-black text-slate-100 tracking-tight">
            {lot.year} {lot.make} {lot.model}
          </h1>

          <div className="flex items-center gap-6 text-xs font-mono text-slate-400">
            <span>Chassis: <strong className="text-slate-200">{lot.chassis_code}</strong></span>
            <span>Date: <strong className="text-slate-200">{lot.auction_date}</strong></span>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <Countdown closingTimeIso={lot.auction_closing_time} />
            </div>
          </div>
        </div>

        {/* Pricing & Bidding Box */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4 shadow-xl">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Starting Bid</span>
              <div className="text-2xl font-black font-mono text-slate-100">
                ¥{lot.starting_price_jpy.toLocaleString()}
              </div>
            </div>

            {lot.marketAverage && (
              <div className="text-right">
                <span className="text-[10px] uppercase font-mono text-slate-400 block">Market Average</span>
                <div className="text-base font-bold font-mono text-emerald-400">
                  ¥{lot.marketAverage.averageSoldPriceJpy.toLocaleString()}
                </div>
                <span className="text-[10px] text-slate-400 font-mono">({lot.marketAverage.sampleSize} verified comps)</span>
              </div>
            )}
          </div>

          {/* Action button */}
          <div>
            {isAuctionEnded ? (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 font-mono">
                Auction closed for bidding
              </div>
            ) : userBid ? (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Your Authorized Ceiling:</span>
                    <span className="font-bold text-amber-400">¥{userBid.max_bid_jpy.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Request Status:</span>
                    <StatusBadge status={userBid.status} />
                  </div>
                </div>
                <button
                  onClick={onNavigateToBids}
                  className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors"
                >
                  Manage Bid Request
                </button>
              </div>
            ) : (
              <button
                onClick={handleOpenBidModal}
                className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/20"
              >
                <Gavel className="w-4 h-4" /> Authorize Bid Request
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Photo Gallery & Auction Sheet Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Photos */}
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center relative shadow-inner">
            {lot.photos && lot.photos.length > 0 ? (
              <img
                src={lot.photos[selectedPhotoIndex] || lot.photos[0]}
                alt={`${lot.year} ${lot.make} ${lot.model} - Grade ${lot.grade} Inspection Photo ${selectedPhotoIndex + 1} - Lot #${lot.lot_number}`}
                className="w-full h-full object-contain"
                loading="eager"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-600">
                <ImageIcon className="w-12 h-12" />
                <span className="text-xs font-mono">Vehicle photography not supplied</span>
              </div>
            )}
          </div>

          {/* Thumbnails row */}
          {lot.photos && lot.photos.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {lot.photos.map((photo, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedPhotoIndex(idx)}
                  className={`w-20 h-14 rounded-lg overflow-hidden border shrink-0 transition-colors ${
                    selectedPhotoIndex === idx
                      ? 'border-amber-500 ring-2 ring-amber-500/20'
                      : 'border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={photo} alt={`${lot.year} ${lot.make} ${lot.model} thumbnail ${idx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}

          {/* Specifications table */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
              <Car className="w-4 h-4 text-amber-500" /> Vehicle Technical Specifications
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Model Year</span>
                <span className="text-slate-100 font-bold">{lot.year}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Odometer Mileage</span>
                <span className="text-slate-100 font-bold">{lot.mileage_km.toLocaleString()} km</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Engine Displacement</span>
                <span className="text-slate-100 font-bold">{lot.engine_cc} cc</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Transmission</span>
                <span className="text-slate-100 font-bold">{lot.transmission}</span>
              </div>
            </div>

            {/* Additional specifications if provided */}
            {lot.specifications && Object.keys(lot.specifications).length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] font-mono text-slate-400 uppercase block mb-2">Equipped Features</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                  {Object.entries(lot.specifications).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-1.5 p-2 rounded bg-slate-950/60 border border-slate-800/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      <span className="capitalize">{key.replace(/_/g, ' ')}:</span>
                      <span className="text-slate-400">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Original Auction Inspection Sheet */}
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" /> Original Auction Sheet
            </h3>

            {lot.auction_sheet_url ? (
              <div className="space-y-3">
                <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 p-2">
                  <a href={lot.auction_sheet_url} target="_blank" rel="noopener noreferrer">
                    <img
                      src={lot.auction_sheet_url}
                      alt={`Japanese Auction Inspection Sheet for ${lot.year} ${lot.make} ${lot.model} - Lot #${lot.lot_number}`}
                      className="w-full h-auto object-contain rounded hover:opacity-95 transition-opacity"
                      loading="lazy"
                    />
                  </a>
                </div>
                <div className="text-[11px] text-slate-400 text-center">
                  Click sheet to expand high-resolution inspection markings.
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2 text-slate-500">
                <FileText className="w-8 h-8 mx-auto text-slate-600" />
                <p className="text-xs font-mono">Original auction inspection sheet image not attached to feed payload.</p>
              </div>
            )}

            {/* Translation status */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                English Inspection Translation
              </span>
              <div className="flex items-center gap-2 text-amber-400 font-medium">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Translation service not configured.</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Original Japanese auction inspector markings and diagram notations are preserved without machine alteration.
              </p>
            </div>
          </div>

          {/* Historical Market Comps */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> Historical Sold Comps
            </h3>

            {historicalStats && historicalStats.comparisons && historicalStats.comparisons.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[11px] font-mono text-slate-400 pb-2 border-b border-slate-800 flex justify-between">
                  <span>Sample Size: {historicalStats.sampleSize}</span>
                  <span>Avg: ¥{historicalStats.averageSoldPriceJpy?.toLocaleString()}</span>
                </div>
                <div className="space-y-1.5">
                  {historicalStats.comparisons.map((comp: any) => (
                    <div key={comp.id} className="p-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono">
                      <div>
                        <div className="text-slate-200 font-semibold">{comp.year} {comp.make} {comp.model}</div>
                        <div className="text-[10px] text-slate-400">{comp.auction_house} &bull; Gr. {comp.grade} &bull; {comp.mileage_km.toLocaleString()} km</div>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-bold">¥{comp.sold_price_jpy.toLocaleString()}</span>
                        <div className="text-[9px] text-slate-400">{comp.auction_date}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 font-mono">
                Insufficient historical data recorded for this vehicle model.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bid Request Submission Modal */}
      <Modal
        isOpen={isBidModalOpen}
        onClose={() => setIsBidModalOpen(false)}
        title={`Authorize Bid Request: ${lot.year} ${lot.make} ${lot.model}`}
        subtitle={`Lot #${lot.lot_number} @ ${lot.auction_house}`}
      >
        <form onSubmit={handleSubmitBidRequest} className="space-y-5">
          {bidError && (
            <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{bidError}</span>
            </div>
          )}

          {/* Deposit eligibility check banner */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Your Available Deposit:</span>
              <span className={`font-bold ${isEligibleDeposit ? 'text-emerald-400' : 'text-rose-400'}`}>
                ¥{(balance?.availableBalanceJpy || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Required Security Deposit Hold:</span>
              <span className="text-slate-200 font-semibold">¥{requiredDeposit.toLocaleString()}</span>
            </div>
            {!isEligibleDeposit && (
              <div className="pt-2 border-t border-slate-800/80 text-rose-300 text-[11px] font-sans flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  Insufficient available funds to place hold. Please submit a bank transfer in the Deposit Ledger before proceeding.
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Authorized Maximum Bid (JPY) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono font-bold text-sm">¥</span>
              <input
                type="number"
                required
                min={lot.starting_price_jpy}
                step="10000"
                value={maxBidJpy || ''}
                onChange={(e) => setMaxBidJpy(Number(e.target.value))}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm font-mono font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 font-mono mt-1 block">
              Starting price: ¥{lot.starting_price_jpy.toLocaleString()}. Bid increment: ¥10,000.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Optional Target Purchase Price (JPY)
            </label>
            <input
              type="number"
              placeholder="e.g. 1500000"
              value={targetPriceJpy}
              onChange={(e) => setTargetPriceJpy(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Bidding Instructions & Notes for Auction Staff
            </label>
            <textarea
              rows={3}
              maxLength={500}
              placeholder="e.g. Stop bidding if grade R damage is confirmed on radiator support..."
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Legal execution boundary confirmation */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 space-y-1 leading-normal">
            <div className="flex items-center gap-1.5 font-semibold text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Auction House Execution Boundary:
            </div>
            <p>
              You are authorizing company staff to execute live bids through our Japanese auction house terminal memberships up to your ceiling. This is an authorization ceiling, not a guaranteed purchase price. If won, hammer price will be recorded authoritatively.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsBidModalOpen(false)}
              className="flex-1 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingBid || !isEligibleDeposit}
              className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/20"
            >
              {isSubmittingBid ? 'Submitting Authorization...' : 'Confirm & Place Hold'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
