import React, { useState } from 'react';
import { apiRequest } from '../../api/client';
import { ShieldAlert, CheckCircle2, Lock, ArrowRight, UserCheck } from 'lucide-react';

interface InitialAdminSetupProps {
  onSuccess: () => void;
}

export const InitialAdminSetup: React.FC<InitialAdminSetupProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('Tokyo Global Motor Export Co., Ltd.');
  const [phone, setPhone] = useState('+81-3-5555-0199');
  const [whatsapp, setWhatsapp] = useState('+81-3-5555-0199');
  const [country, setCountry] = useState('Japan');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 10) {
      setError('Master administrator password must be at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest('/api/auth/setup-admin', {
        method: 'POST',
        body: {
          email,
          password,
          fullName,
          companyName,
          phone,
          whatsapp,
          country
        }
      });
      setCompleted(true);
    } catch (err: any) {
      setError(err.message || 'Failed to initialize administrator account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (completed) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-emerald-800/80 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-emerald-950/80 border border-emerald-700 mx-auto flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Primary Administrator Initialized</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            The master administrative account has been securely provisioned. Public initialization has now been permanently locked. Please sign in to access the administrative console.
          </p>
          <button
            onClick={onSuccess}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors"
          >
            Proceed to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-950/80 text-amber-400 border border-amber-800/80">
            <ShieldAlert className="w-3.5 h-3.5" />
            FIRST-TIME DEPLOYMENT WIZARD
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">Provision Root Administrator</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            No existing administrator was detected in the database. As per security rules, please initialize the primary corporate export administrator. This setup route will automatically self-destruct once provisioned.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Kenji Takahashi"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@tokyoglobal-export.jp"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Master Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 10 characters"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/20"
            >
              {isSubmitting ? (
                <span>Generating Cryptographic Keys...</span>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" /> Provision Root Admin & Lock Bootstrap
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
