import React from 'react';
import { ShieldCheck, Lock, Award, Building2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-slate-900 bg-slate-950 text-slate-400 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-900">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2 text-slate-100 font-bold text-sm tracking-wide">
              <Building2 className="w-4 h-4 text-amber-500" />
              TOKYO GLOBAL MOTOR EXPORT CO., LTD.
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
              Licensed Japanese Automotive Exporter & Wholesaler (Tokyo Public Safety Commission Secondhand Goods Dealer License #301041908214). Serving certified international motor vehicle dealers and commercial importers across 45+ jurisdictions.
            </p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-emerald-400" /> End-to-End Encrypted</span>
              <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-amber-400" /> Private B2B Access Only</span>
              <span className="flex items-center gap-1"><Award className="w-3 h-3 text-blue-400" /> USS / TAA / JU Member</span>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-300">Auction Execution Policy</h4>
            <p className="text-[11px] text-slate-400 leading-normal">
              Clients submit maximum bid authorization limits. All live hall bids are executed by licensed Japanese company auctioneers via official terminal memberships. No third-party automated bot execution.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-300">Financial Integrity</h4>
            <p className="text-[11px] text-slate-400 leading-normal">
              All transactions operate strictly in Japanese Yen (JPY). Available balances and holds are enforced authoritatively via transaction-based double-entry ledgers.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-mono">
          <div>
            &copy; {new Date().getFullYear()} Tokyo Global Motor Export Co., Ltd. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <span>Server Time: JST (UTC+9)</span>
            <span>Security Architecture: Zero-Trust RLS</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
