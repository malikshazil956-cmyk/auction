import React, { useState, useEffect } from 'react';
import { AuctionLot } from '../../types';
import { apiRequest } from '../../api/client';
import { Countdown } from '../../components/Countdown';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { SEOHead } from '../../components/SEOHead';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import {
  Search,
  Filter,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Car,
  Clock,
  Layers,
  ArrowUpDown,
  TrendingUp,
  Image as ImageIcon,
  ShieldCheck,
  Ship,
  Award,
  Globe2,
  DollarSign
} from 'lucide-react';

interface InventoryPageProps {
  onSelectLot: (lotId: string) => void;
}

export const InventoryPage: React.FC<InventoryPageProps> = ({ onSelectLot }) => {
  const [lots, setLots] = useState<AuctionLot[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination state
  const [search, setSearch] = useState('');
  const [make, setMake] = useState('');
  const [auctionHouse, setAuctionHouse] = useState('');
  const [grade, setGrade] = useState('');
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');
  const [minMileage, setMinMileage] = useState('');
  const [maxMileage, setMaxMileage] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [status, setStatus] = useState('active');
  const [sortBy, setSortBy] = useState('closing_time');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // Currency display state
  const [currency, setCurrency] = useState<'JPY' | 'USD' | 'EUR' | 'AUD' | 'GBP'>('JPY');
  const exchangeRates: Record<string, number> = {
    JPY: 1,
    USD: 1 / 154,
    EUR: 1 / 167,
    AUD: 1 / 100,
    GBP: 1 / 198
  };

  const formatPrice = (jpy: number) => {
    if (currency === 'JPY') {
      return `¥${jpy.toLocaleString()}`;
    }
    const converted = Math.round(jpy * (exchangeRates[currency] || 1));
    const symbols: Record<string, string> = { USD: '$', EUR: '€', AUD: 'A$', GBP: '£' };
    return `${symbols[currency] || ''}${converted.toLocaleString()} ${currency}`;
  };

  // Filter facets
  const [facets, setFacets] = useState<{ makes: string[]; auctionHouses: string[] }>({
    makes: [],
    auctionHouses: []
  });

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const fetchLots = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.set('search', search);
      if (make) queryParams.set('make', make);
      if (auctionHouse) queryParams.set('auctionHouse', auctionHouse);
      if (grade) queryParams.set('grade', grade);
      if (minYear) queryParams.set('minYear', minYear);
      if (maxYear) queryParams.set('maxYear', maxYear);
      if (minMileage) queryParams.set('minMileage', minMileage);
      if (maxMileage) queryParams.set('maxMileage', maxMileage);
      if (minPrice) queryParams.set('minPrice', minPrice);
      if (maxPrice) queryParams.set('maxPrice', maxPrice);
      if (status) queryParams.set('status', status);
      queryParams.set('sortBy', sortBy);
      queryParams.set('sortOrder', sortOrder);
      queryParams.set('page', String(page));
      queryParams.set('limit', String(limit));

      const data = await apiRequest<{
        lots: AuctionLot[];
        pagination: { total: number; page: number; limit: number; totalPages: number };
        facets: { makes: string[]; auctionHouses: string[] };
      }>(`/api/lots?${queryParams.toString()}`);

      setLots(data.lots);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
      if (data.facets) setFacets(data.facets);
    } catch (err: any) {
      setError(err.message || 'Failed to load vehicle auction inventory.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLots();
  }, [page, limit, sortBy, sortOrder, status]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLots();
  };

  const handleResetFilters = () => {
    setSearch('');
    setMake('');
    setAuctionHouse('');
    setGrade('');
    setMinYear('');
    setMaxYear('');
    setMinMileage('');
    setMaxMileage('');
    setMinPrice('');
    setMaxPrice('');
    setStatus('active');
    setSortBy('closing_time');
    setSortOrder('asc');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEOHead
        title="Japanese Auto Auction Live Inventory & Bidding | Overseas Vehicle Export"
        description="Browse live vehicle inventory from Japan auto auctions (USS, TAA, HAA, JU, CAA, MIRIVE). Official inspector grades, translated condition reports, FOB/CIF cost calculator, and worldwide shipping."
        keywords="Japanese auto auction, JDM cars for sale, export car from Japan, USS auction live, Tokyo car exporter, JDM import"
        canonicalPath="/inventory"
      />

      {/* Visual Breadcrumb Navigation */}
      <Breadcrumbs
        items={[
          { label: 'Home', path: '/' },
          { label: 'Live Auction Inventory', path: '/inventory' }
        ]}
      />

      {/* Corporate Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-6 md:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl -z-10"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-amber-500 text-slate-950 tracking-wider">
                TOKYO GLOBAL EXPORT
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono text-emerald-300 bg-emerald-950/80 border border-emerald-800">
                Live Japanese Auction Terminal
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono text-amber-300 bg-amber-950/80 border border-amber-800">
                License #301041908214
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-100 tracking-tight">
              Japanese Vehicle Auction <span className="text-amber-500">Live Inventory & Bidding</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Direct corporate bidding access to official Japanese auto auction houses (USS, TAA, HAA, JU, CAA, MIRIVE). Official inspector grading, translated condition sheets, and Ro-Ro / container export to overseas ports worldwide.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
              <div className="flex items-center gap-1.5 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verified Inspection Sheets</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <Ship className="w-4 h-4 text-blue-400" />
                <span>Yokohama & Kobe Port Dispatch</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Zero-Bot Licensed Bidding</span>
              </div>
            </div>
          </div>

          {/* Demo Inventory Notice Box */}
          <div className="bg-slate-950/80 border border-amber-500/40 rounded-xl p-4 lg:w-80 shrink-0 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs font-mono uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              Preview & Evaluation Mode
            </div>
            <p className="text-[11px] text-slate-300 leading-normal">
              Realistic demo vehicles loaded (R34 GT-R, Supra Twin Turbo, RX-7 Spirit R, NSX, Land Cruiser GR). Feel free to click any vehicle to inspect photos, grades, translation sheets, and landed cost breakdowns.
            </p>
            <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800">
              {total} Demo Lots Synchronized &bull; JPY Base
            </div>
          </div>
        </div>
      </div>

      {/* Top Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-100 tracking-tight">Active Auction Lots</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {total} LOTS
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any car card to open the complete inspection dossier and landed cost calculator.
          </p>
        </div>

        {/* View & Currency controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Switcher */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
            <span className="text-slate-400 text-[10px] uppercase font-bold mr-1">Currency:</span>
            {(['JPY', 'USD', 'EUR', 'AUD', 'GBP'] as const).map((curr) => (
              <button
                key={curr}
                onClick={() => setCurrency(curr)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  currency === curr
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {curr}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
            <span>Show:</span>
            {[20, 50, 100].map((sz) => (
              <button
                key={sz}
                onClick={() => {
                  setLimit(sz);
                  setPage(1);
                }}
                className={`px-2 py-1 rounded text-xs ${
                  limit === sz
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              showAdvancedFilters
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <form onSubmit={handleApplyFilters} className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by make, model, lot #, or chassis code..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <select
              value={make}
              onChange={(e) => setMake(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
            >
              <option value="">All Makes</option>
              {facets.makes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={auctionHouse}
              onChange={(e) => setAuctionHouse(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
            >
              <option value="">All Auction Houses</option>
              {facets.auctionHouses.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Advanced Filters Expandable Drawer */}
        {showAdvancedFilters && (
          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Min Year</label>
              <input
                type="number"
                placeholder="1990"
                value={minYear}
                onChange={(e) => setMinYear(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Max Year</label>
              <input
                type="number"
                placeholder="2025"
                value={maxYear}
                onChange={(e) => setMaxYear(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Min Mileage (km)</label>
              <input
                type="number"
                placeholder="0"
                value={minMileage}
                onChange={(e) => setMinMileage(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Max Mileage (km)</label>
              <input
                type="number"
                placeholder="150000"
                value={maxMileage}
                onChange={(e) => setMaxMileage(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Inspector Grade</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              >
                <option value="">All Grades</option>
                <option value="6.0">Grade 6.0 / As New</option>
                <option value="5.0">Grade 5.0 / Pristine</option>
                <option value="4.5">Grade 4.5 / Excellent</option>
                <option value="4.0">Grade 4.0 / Clean</option>
                <option value="3.5">Grade 3.5 / Average</option>
                <option value="RA">Grade RA / Repaired</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Sort By</label>
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [b, o] = e.target.value.split(':');
                  setSortBy(b);
                  setSortOrder(o);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 text-xs"
              >
                <option value="closing_time:asc">Closing Time (Earliest First)</option>
                <option value="price:asc">Price: Low to High</option>
                <option value="price:desc">Price: High to Low</option>
                <option value="mileage:asc">Mileage: Low to High</option>
                <option value="year:desc">Year: Newest First</option>
              </select>
            </div>
          </div>
        )}
      </form>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Synchronizing Japanese auction inventory...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      ) : lots.length === 0 ? (
        <EmptyState
          title="No Auction Lots Found"
          description="No auction lots matched your search criteria. Try broadening your make, year or auction house filters."
          badge="EMPTY RESULTS"
          actionText="Clear Filter Parameters"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {lots.map((lot) => {
            const thumbnail = lot.photos && lot.photos.length > 0 ? lot.photos[0] : null;

            return (
              <div
                key={lot.id}
                onClick={() => onSelectLot(lot.id)}
                className="cursor-pointer group flex flex-col rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/60 overflow-hidden shadow-lg transition-all hover:-translate-y-1"
              >
                {/* Image & Badges */}
                <div className="relative aspect-video bg-slate-950 overflow-hidden flex items-center justify-center">
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt={`${lot.year} ${lot.make} ${lot.model} - Grade ${lot.grade} Lot #${lot.lot_number} at ${lot.auction_house}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-slate-600">
                      <ImageIcon className="w-8 h-8" />
                      <span className="text-[10px] font-mono">Photo not provided</span>
                    </div>
                  )}

                  {/* Lot number & House badge */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-950/90 text-amber-400 border border-amber-500/40 text-[11px] font-mono font-bold tracking-wider">
                      Lot #{lot.lot_number}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950/90 text-slate-300 border border-slate-700 text-[11px] font-medium">
                      {lot.auction_house}
                    </span>
                  </div>

                  {/* Demo indicator & Grade Badge */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-mono font-black uppercase">
                      DEMO
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950/90 text-emerald-400 border border-emerald-600 text-xs font-mono font-extrabold shadow">
                      Grade {lot.grade}
                    </span>
                  </div>

                  {/* Countdown overlay at bottom */}
                  <div className="absolute bottom-2.5 left-2.5">
                    <Countdown closingTimeIso={lot.auction_closing_time} />
                  </div>
                </div>

                {/* Info body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100 group-hover:text-amber-400 transition-colors line-clamp-1">
                      {lot.year} {lot.make} {lot.model}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 line-clamp-1">
                      Chassis: {lot.chassis_code} &bull; {lot.engine_cc}cc
                    </div>
                  </div>

                  {/* Specs row */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono py-2 border-y border-slate-800/80 text-slate-300">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase block">Mileage:</span>
                      {lot.mileage_km.toLocaleString()} km
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase block">Transmission:</span>
                      {lot.transmission}
                    </div>
                  </div>

                  {/* Pricing footer */}
                  <div className="pt-1 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Starting Bid</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-extrabold font-mono text-slate-100">
                          {formatPrice(lot.starting_price_jpy)}
                        </span>
                        {currency !== 'JPY' && (
                          <span className="text-[10px] font-mono text-slate-400">
                            (¥{lot.starting_price_jpy.toLocaleString()})
                          </span>
                        )}
                      </div>
                    </div>

                    {lot.marketAverage ? (
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-mono flex items-center justify-end gap-1">
                          <TrendingUp className="w-3 h-3 text-emerald-400" /> Market Avg
                        </span>
                        <span className="text-xs font-bold font-mono text-emerald-400">
                          {formatPrice(lot.marketAverage.averageSoldPriceJpy)}
                        </span>
                      </div>
                    ) : (
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-mono">Verified Lot</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <div className="text-xs text-slate-400 font-mono">
            Showing Page <strong className="text-slate-200">{page}</strong> of{' '}
            <strong className="text-slate-200">{totalPages}</strong> ({total} total lots)
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono px-3 py-1 bg-slate-900 rounded border border-slate-800 text-amber-400">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
