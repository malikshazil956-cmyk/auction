import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import { SEOHead } from '../../components/SEOHead';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import {
  Calculator,
  Ship,
  Info,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Layers,
  ArrowRight
} from 'lucide-react';

export const CostCalculatorPage: React.FC = () => {
  const [vehiclePriceJpy, setVehiclePriceJpy] = useState<number>(1500000);
  const [destinationPort, setDestinationPort] = useState<string>('Yokohama');
  const [shippingType, setShippingType] = useState<'RORO' | 'Container'>('RORO');
  const [result, setResult] = useState<any>(null);
  const [availablePorts, setAvailablePorts] = useState<string[]>([]);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const calculate = async () => {
    setIsCalculating(true);
    setError(null);
    try {
      const data = await apiRequest('/api/calculator/calculate', {
        method: 'POST',
        body: {
          vehiclePriceJpy,
          destinationPort,
          shippingType
        }
      });
      setResult(data);
      if (data.availablePorts) setAvailablePorts(data.availablePorts);
    } catch (err: any) {
      setError(err.message || 'Calculation failed.');
    } finally {
      setIsCalculating(false);
    }
  };

  useEffect(() => {
    calculate();
  }, [vehiclePriceJpy, destinationPort, shippingType]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEOHead
        title="Japanese Vehicle Export Landed Cost Calculator | Japan Auto Auction"
        description="Calculate complete FOB and CIF landed export costs for Japanese auction vehicles. Itemized Breakdown including auction house fee, inland transport, customs deregistration, and Ro-Ro / container freight."
        keywords="Japanese car export cost calculator, JDM landed cost calculator, FOB Japan car shipping, JDM shipping cost calculator"
        canonicalPath="/calculator"
      />

      <Breadcrumbs
        items={[
          { label: 'Home', path: '/' },
          { label: 'Export Landed Cost Calculator', path: '/calculator' }
        ]}
      />

      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <Calculator className="w-6 h-6 text-amber-500" />
          Export Landed Cost Calculator
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Estimate total export expenditure to FOB/CIF terms. Calculated in base currency (JPY) with verified tariffs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Parameters Form */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-xl">
          <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200">
            Cost Parameter Inputs
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Estimated Vehicle Price / Hammer Price (JPY) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono font-bold text-sm">¥</span>
              <input
                type="number"
                min="0"
                step="50000"
                value={vehiclePriceJpy}
                onChange={(e) => setVehiclePriceJpy(Number(e.target.value))}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm font-mono font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Japanese Departure Port *
            </label>
            <select
              value={destinationPort}
              onChange={(e) => setDestinationPort(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
            >
              {(availablePorts.length > 0 ? availablePorts : ['Yokohama', 'Kobe', 'Nagoya', 'Moji']).map((port) => (
                <option key={port} value={port}>
                  Port of {port}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Maritime Freight Mode *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShippingType('RORO')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  shippingType === 'RORO'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Ship className="w-4 h-4" /> RORO Vessel
              </button>
              <button
                type="button"
                onClick={() => setShippingType('Container')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  shippingType === 'Container'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-4 h-4" /> Containerized (40ft/20ft)
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 leading-normal flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              Landed cost excludes destination country import duties, VAT/GST, and local compliance certification (e.g. JEVIC/VTNZ), which are settled by the consignee at discharge port.
            </span>
          </div>
        </div>

        {/* Breakdown Output */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-6 shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-200">
                Itemized Cost Breakdown
              </h2>
              <span className="text-[11px] font-mono font-bold text-amber-400">Currency: JPY</span>
            </div>

            {error ? (
              <div className="p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">{error}</div>
            ) : result && result.breakdown ? (
              <div className="space-y-2.5 font-mono text-xs">
                <div className="flex justify-between py-1 text-slate-300">
                  <span className="font-sans">Vehicle Purchase Price:</span>
                  <span className="font-bold text-slate-100">
                    ¥{result.breakdown.vehiclePriceJpy.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span className="font-sans">Export Auction Commission:</span>
                  <span className="text-slate-100">
                    ¥{result.breakdown.companyCommissionJpy.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span className="font-sans">Inland Transportation to Port:</span>
                  <span className="text-slate-100">
                    ¥{result.breakdown.inlandTransportJpy.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span className="font-sans">Export Customs Deregistration & Documentation:</span>
                  <span className="text-slate-100">
                    ¥{result.breakdown.exportDeregistrationJpy.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-300">
                  <span className="font-sans">Ocean Freight ({result.shippingType} from {result.destinationPort}):</span>
                  <span className="text-slate-100">
                    ¥{result.breakdown.oceanFreightJpy ? result.breakdown.oceanFreightJpy.toLocaleString() : 'N/A'}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-between items-baseline text-base">
                  <span className="font-sans font-bold text-slate-200">Total Landed Estimate (JPY):</span>
                  <span className="font-black text-2xl font-mono text-amber-400">
                    ¥{result.breakdown.totalLandedCostJpy ? result.breakdown.totalLandedCostJpy.toLocaleString() : 'Incomplete'}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Honest Currency Conversion Status */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 font-mono">
            <span className="text-[10px] uppercase text-slate-400 font-bold block">
              Foreign Currency Conversions (USD / EUR / AUD)
            </span>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-sans">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Status: <strong>Data unavailable</strong>. {result?.exchangeRates?.notice}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-500">
              <div className="p-2 rounded bg-slate-900 border border-slate-800 text-center">USD: Unavailable</div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 text-center">EUR: Unavailable</div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 text-center">AUD: Unavailable</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
