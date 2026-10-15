import React, { useState, useEffect } from 'react';
import { Shipment } from '../../types';
import { apiRequest, getStoredToken } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import {
  Ship,
  FileText,
  Download,
  Calendar,
  Anchor,
  CheckCircle2,
  Lock,
  ArrowRight
} from 'lucide-react';

export const ShipmentsPage: React.FC = () => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchShipments() {
      setIsLoading(true);
      try {
        const data = await apiRequest<Shipment[]>('/api/shipping');
        setShipments(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load shipments.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchShipments();
  }, []);

  const handleDownloadDoc = (docId: string, fileName: string) => {
    const token = getStoredToken();
    const downloadUrl = `/api/shipping/documents/${docId}/download`;

    // Download with auth header via fetch and blob
    fetch(downloadUrl, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('Document download unauthorized or not found');
        return res.blob();
      })
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      })
      .catch(err => alert(err.message));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Ship className="w-6 h-6 text-sky-400" />
            Vessel Tracking & Shipping Documentation
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative maritime logistics updates. Shipping states are displayed strictly based on verified carrier manifests.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading shipping manifests...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : shipments.length === 0 ? (
        <EmptyState
          title="No Active Shipping Bookings"
          description="Shipping schedules will appear once an invoice is issued and ocean freight booking is confirmed with shipping lines (e.g., Toyofuji, ECL, Hoegh, Armacup)."
          badge="ZERO SHIPMENTS SCHEDULED"
        />
      ) : (
        <div className="space-y-6">
          {shipments.map((s) => (
            <div
              key={s.id}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-sky-950/80 border border-sky-800 flex items-center justify-center text-sky-400">
                    <Anchor className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-100">
                      {s.year} {s.make} {s.model}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400">
                      Chassis: {s.chassis_code} &bull; Lot #{s.lot_number}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  <span className="px-2.5 py-0.5 rounded text-xs font-mono uppercase bg-slate-950 text-slate-400 border border-slate-800">
                    {s.shipping_type}
                  </span>
                </div>
              </div>

              {/* Voyage and route details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800/80 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Destination Port</span>
                  <span className="text-slate-200 font-bold">{s.destination_port}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Vessel & Voyage</span>
                  <span className="text-slate-200">
                    {s.vessel_name ? `${s.vessel_name} (${s.voyage_number || 'TBA'})` : 'Booking Pending'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">ETD (Japan Departure)</span>
                  <span className="text-slate-200">{s.etd_date || 'Pending Schedule'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">ETA (Discharge Port)</span>
                  <span className="text-emerald-400 font-bold">{s.eta_date || 'Pending Schedule'}</span>
                </div>
              </div>

              {/* Private documents section */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-500" /> Export & Shipping Documents
                </span>

                {s.documents && s.documents.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {s.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="truncate">
                          <span className="text-[10px] font-mono uppercase text-amber-400 block truncate">
                            {doc.doc_type.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-slate-200 truncate block font-sans" title={doc.file_name}>
                            {doc.file_name}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDownloadDoc(doc.id, doc.file_name)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0"
                          title="Download document securely"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 font-mono">
                    Official documents (e.g., Export Certificate, Bill of Lading, JEVIC/EAA inspection) will be uploaded by port staff once customs cleared and loaded.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
