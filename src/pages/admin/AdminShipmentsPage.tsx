import React, { useState, useEffect } from 'react';
import { Shipment } from '../../types';
import { apiRequest, getStoredToken } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import {
  Ship,
  Upload,
  Calendar,
  Anchor,
  FileText,
  Download,
  CheckCircle2,
  AlertCircle,
  Plus
} from 'lucide-react';

export const AdminShipmentsPage: React.FC = () => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit shipment modal
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [status, setStatus] = useState<string>('booked');
  const [vesselName, setVesselName] = useState<string>('');
  const [voyageNumber, setVoyageNumber] = useState<string>('');
  const [bookingReference, setBookingReference] = useState<string>('');
  const [etdDate, setEtdDate] = useState<string>('');
  const [etaDate, setEtaDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Upload document modal
  const [uploadShipmentId, setUploadShipmentId] = useState<string | null>(null);
  const [docType, setDocType] = useState<string>('export_certificate');
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const fetchShipments = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest<Shipment[]>('/api/shipping');
      setShipments(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load shipments.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, []);

  const handleOpenEdit = (s: Shipment) => {
    setSelectedShipment(s);
    setStatus(s.status);
    setVesselName(s.vessel_name || '');
    setVoyageNumber(s.voyage_number || '');
    setBookingReference(s.booking_reference || '');
    setEtdDate(s.etd_date || '');
    setEtaDate(s.eta_date || '');
    setNotes(s.notes || '');
  };

  const handleSaveShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipment) return;

    setIsUpdating(true);
    try {
      await apiRequest(`/api/shipping/${selectedShipment.id}/update`, {
        method: 'POST',
        body: {
          status,
          vesselName: vesselName || null,
          voyageNumber: voyageNumber || null,
          bookingReference: bookingReference || null,
          etdDate: etdDate || null,
          etaDate: etaDate || null,
          notes: notes || null
        }
      });
      setSelectedShipment(null);
      await fetchShipments();
    } catch (err: any) {
      alert(err.message || 'Failed to update shipment');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadShipmentId || !fileToUpload) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('docType', docType);
      formData.append('shipping_doc', fileToUpload);

      await apiRequest(`/api/shipping/${uploadShipmentId}/documents`, {
        method: 'POST',
        body: formData,
        isFormData: true
      });

      setUploadShipmentId(null);
      setFileToUpload(null);
      await fetchShipments();
    } catch (err: any) {
      alert(err.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadDoc = (docId: string, fileName: string) => {
    const token = getStoredToken();
    fetch(`/api/shipping/documents/${docId}/download`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Download failed');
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
            Vessel Tracking & Maritime Documentation
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Update vessel voyages, loading dates, and attach verified export inspection certificates and bills of lading.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading vessel manifests...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs">{error}</div>
      ) : shipments.length === 0 ? (
        <EmptyState
          title="No Active Shipments"
          description="Shipment tracking cards are generated automatically whenever an invoice is issued for a won vehicle lot."
          badge="ZERO SHIPMENTS"
        />
      ) : (
        <div className="space-y-6">
          {shipments.map((s) => (
            <div
              key={s.id}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-bold text-slate-100">
                      {s.year} {s.make} {s.model}
                    </h3>
                    <StatusBadge status={s.status} />
                    <span className="text-xs text-slate-400 font-mono">
                      Consignee: {s.client_company} ({s.client_name})
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    Lot #{s.lot_number} &bull; Chassis: {s.chassis_code} &bull; Port: {s.destination_port}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setUploadShipmentId(s.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Attach Document
                  </button>
                  <button
                    onClick={() => handleOpenEdit(s)}
                    className="px-3 py-1.5 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-800 text-sky-300 text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    Update Manifest
                  </button>
                </div>
              </div>

              {/* Voyage Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Vessel Name</span>
                  <span className="text-slate-200 font-bold">{s.vessel_name || 'TBA'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Booking Reference</span>
                  <span className="text-slate-200">{s.booking_reference || 'Pending'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Japan Departure (ETD)</span>
                  <span className="text-slate-200">{s.etd_date || 'Pending'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Destination Arrival (ETA)</span>
                  <span className="text-emerald-400 font-bold">{s.eta_date || 'Pending'}</span>
                </div>
              </div>

              {/* Uploaded Documents */}
              {s.documents && s.documents.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">
                    Attached Private Documents ({s.documents.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {s.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-2 px-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2 text-xs font-mono"
                      >
                        <span className="text-amber-400 uppercase text-[10px]">{doc.doc_type.replace('_', ' ')}:</span>
                        <span className="text-slate-300 font-sans">{doc.file_name}</span>
                        <button
                          onClick={() => handleDownloadDoc(doc.id, doc.file_name)}
                          className="text-slate-400 hover:text-amber-400 p-1"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Manifest Modal */}
      {selectedShipment && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedShipment(null)}
          title={`Update Manifest: ${selectedShipment.year} ${selectedShipment.make} ${selectedShipment.model}`}
          subtitle={`Consignee: ${selectedShipment.client_company}`}
        >
          <form onSubmit={handleSaveShipment} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Carrier Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="pending_booking">Pending Booking</option>
                <option value="booked">Vessel Booked</option>
                <option value="loaded">Vehicle Loaded on Vessel</option>
                <option value="departed">Vessel Departed Port</option>
                <option value="arrived">Arrived at Destination</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Vessel Name</label>
                <input
                  type="text"
                  placeholder="e.g. TOYOFUJI MARU"
                  value={vesselName}
                  onChange={(e) => setVesselName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Voyage Number</label>
                <input
                  type="text"
                  placeholder="e.g. V.094A"
                  value={voyageNumber}
                  onChange={(e) => setVoyageNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Carrier Booking Reference</label>
              <input
                type="text"
                placeholder="e.g. BK-ECL-202610-881"
                value={bookingReference}
                onChange={(e) => setBookingReference(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ETD (Departure Date)</label>
                <input
                  type="date"
                  value={etdDate}
                  onChange={(e) => setEtdDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ETA (Arrival Date)</label>
                <input
                  type="date"
                  value={etaDate}
                  onChange={(e) => setEtaDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedShipment(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdating}
                className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                {isUpdating ? 'Saving...' : 'Update Manifest'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Upload Document Modal */}
      {uploadShipmentId && (
        <Modal
          isOpen={true}
          onClose={() => setUploadShipmentId(null)}
          title="Upload Shipping Document"
          subtitle="File will be stored securely in private storage"
        >
          <form onSubmit={handleUploadDocument} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Document Classification *</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="export_certificate">Export Certificate (Yushutsu Massho)</option>
                <option value="bill_of_lading">Original Bill of Lading (B/L) / Sea Waybill</option>
                <option value="inspection_certificate">Radiation & Roadworthiness Certificate (JEVIC/EAA)</option>
                <option value="commercial_invoice">Signed Commercial Invoice & Packing List</option>
                <option value="other">Other Shipping File</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Select File (PDF, JPG, PNG - Max 15MB) *</label>
              <input
                type="file"
                required
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setFileToUpload(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUploadShipmentId(null)}
                className="py-2 px-4 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading || !fileToUpload}
                className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                {isUploading ? 'Uploading...' : 'Save & Encrypt Document'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
