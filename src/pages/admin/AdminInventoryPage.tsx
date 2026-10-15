import React, { useState, useEffect } from 'react';
import { AuctionLot } from '../../types';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Car,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Archive,
  Database,
  ArrowRight,
  FileCode,
  Layers,
  Clock
} from 'lucide-react';

export const AdminInventoryPage: React.FC = () => {
  const [lots, setLots] = useState<AuctionLot[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPayload, setImportPayload] = useState('');
  const [importResult, setImportResult] = useState<any | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const fetchLots = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest<{ lots: AuctionLot[]; pagination: { total: number } }>('/api/lots?status=all&limit=50');
      setLots(data.lots);
      setTotal(data.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load inventory.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLots();
  }, []);

  const handleArchiveLot = async (lotId: string) => {
    if (!confirm('Archive this lot? It will be removed from active client inventory while preserving all bid and invoice references.')) return;
    try {
      await apiRequest(`/api/lots/${lotId}/status`, {
        method: 'POST',
        body: { status: 'archived' }
      });
      await fetchLots();
    } catch (err: any) {
      alert(err.message || 'Failed to archive lot');
    }
  };

  const handleExecuteImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsImporting(true);
    setImportError(null);
    setImportResult(null);

    try {
      let parsed = JSON.parse(importPayload);
      if (!Array.isArray(parsed) && parsed.lots && Array.isArray(parsed.lots)) {
        parsed = parsed.lots;
      }
      if (!Array.isArray(parsed)) {
        throw new Error('Payload must be a JSON array of lot records.');
      }

      const res = await apiRequest('/api/integrations/import-lots', {
        method: 'POST',
        body: { lots: parsed }
      });

      setImportResult(res);
      await fetchLots();
    } catch (err: any) {
      setImportError(err.message || 'Batch import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const loadExampleTemplate = () => {
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const dateStr = tomorrow.toISOString().split('T')[0];
    const closingStr = new Date(tomorrow.getTime() + 5 * 60 * 60 * 1000).toISOString();

    const sample = [
      {
        source_feed: "USS_EDI",
        external_lot_id: "USS-TYO-88019",
        lot_number: "88019",
        auction_house: "USS Tokyo",
        auction_date: dateStr,
        auction_closing_time: closingStr,
        make: "Toyota",
        model: "Land Cruiser Prado",
        year: 2021,
        grade: "4.5",
        mileage_km: 34200,
        transmission: "Automatic",
        engine_cc: 2800,
        chassis_code: "GDJ150-0089211",
        starting_price_jpy: 3800000,
        sold_price_jpy: null,
        auction_sheet_url: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80",
        photos: [
          "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80"
        ],
        specifications: { sunroof: "Yes", leather: "Black", navigation: "Factory", seating: 7 },
        status: "active"
      },
      {
        source_feed: "TAA_EDI",
        external_lot_id: "TAA-KNT-44012",
        lot_number: "44012",
        auction_house: "TAA Kanto",
        auction_date: dateStr,
        auction_closing_time: closingStr,
        make: "Nissan",
        model: "Skyline GT-R",
        year: 1999,
        grade: "4",
        mileage_km: 78500,
        transmission: "6-Speed Manual",
        engine_cc: 2600,
        chassis_code: "BNR34-001928",
        starting_price_jpy: 14500000,
        sold_price_jpy: null,
        auction_sheet_url: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80",
        photos: [
          "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80"
        ],
        specifications: { v_spec: "Yes", exhaust: "Nismo", rb26dett: "Original" },
        status: "active"
      }
    ];

    setImportPayload(JSON.stringify(sample, null, 2));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Car className="w-6 h-6 text-amber-500" />
            Auction Feed & Inventory Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Schema-validated import adapter, idempotent upserts, duplicate detection, and lot lifecycle controls.
          </p>
        </div>

        <button
          onClick={() => {
            setImportError(null);
            setImportResult(null);
            setIsImportModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
        >
          <Upload className="w-4 h-4" /> Ingest Batch via Adapter
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading inventory database...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : lots.length === 0 ? (
        <EmptyState
          title="Auction Inventory Database is Empty"
          description="No auction lots exist in the database. Use the Modular Batch Ingestion Adapter to import real Japanese auction lots according to the validated schema."
          badge="ZERO LOTS"
          actionText="Open Import Adapter"
          onAction={() => {
            loadExampleTemplate();
            setIsImportModalOpen(true);
          }}
        />
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Lot # & House</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Chassis</th>
                  <th className="px-4 py-3">Grade & Mileage</th>
                  <th className="px-4 py-3">Starting Bid</th>
                  <th className="px-4 py-3">Sold Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {lots.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-amber-400">Lot #{l.lot_number}</div>
                      <div className="text-[10px] text-slate-500">{l.auction_house}</div>
                    </td>
                    <td className="px-4 py-3.5 font-sans font-bold text-slate-200">
                      {l.year} {l.make} {l.model}
                    </td>
                    <td className="px-4 py-3.5 text-slate-400">{l.chassis_code}</td>
                    <td className="px-4 py-3.5 text-slate-300">
                      Gr. {l.grade} &bull; {l.mileage_km.toLocaleString()} km
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-200">
                      ¥{l.starting_price_jpy.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-emerald-400">
                      {l.sold_price_jpy ? `¥${l.sold_price_jpy.toLocaleString()}` : '-'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {l.status === 'active' && (
                        <button
                          onClick={() => handleArchiveLot(l.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors"
                          title="Archive lot safely"
                        >
                          Archive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import Adapter Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Modular Auction Feed Ingestion Adapter"
        subtitle="Zod schema-validated JSON payload ingestion with duplicate detection"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleExecuteImport} className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-mono">Payload Format: JSON Array of lots</span>
            <button
              type="button"
              onClick={loadExampleTemplate}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
            >
              <FileCode className="w-3.5 h-3.5" /> Load Valid Schema Template
            </button>
          </div>

          {importError && (
            <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
              {importError}
            </div>
          )}

          {importResult && (
            <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs space-y-1 font-mono">
              <div className="font-bold flex items-center gap-1.5 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Batch Import Executed Successfully
              </div>
              <div>Batch ID: {importResult.batchId}</div>
              <div>Received: {importResult.totalReceived} | Inserted: {importResult.inserted} | Updated: {importResult.updated}</div>
              {importResult.errorCount > 0 && (
                <div className="text-rose-400 font-sans text-[11px] pt-1">
                  Encountered {importResult.errorCount} skipped/invalid items:
                  {importResult.errors.map((e: any, i: number) => (
                    <div key={i}>Lot #{e.lotNumber}: {e.error}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <textarea
            rows={10}
            required
            value={importPayload}
            onChange={(e) => setImportPayload(e.target.value)}
            placeholder="Paste JSON array matching RawAuctionLotSchema..."
            className="w-full p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
          />

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-bold text-slate-300 font-mono">Adapter Ingestion Safeguards:</div>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Compound unique key matching: (auction_house, lot_number, auction_date) prevents duplicate lot creation.</li>
              <li>Safe upsert protects existing client bid requests, invoices, and ledger records.</li>
              <li>Authoritative server timestamps are enforced on auction closing deadlines.</li>
            </ul>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isImporting || !importPayload.trim()}
              className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20"
            >
              {isImporting ? 'Validating & Ingesting...' : 'Run Idempotent Import'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
