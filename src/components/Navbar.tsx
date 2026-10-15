import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { JstClock } from './JstClock';
import {
  Car,
  Gavel,
  Wallet,
  FileText,
  Ship,
  Calculator,
  Bookmark,
  Shield,
  Users,
  Layers,
  Settings,
  Bell,
  LogOut,
  LogIn,
  Menu,
  X,
  Activity,
  BarChart3,
  ExternalLink,
  Eye
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { user, balance, unreadNotificationsCount, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const isApprovedClient = user?.role === 'client' && user?.status === 'approved';

  const publicNav = [
    { id: 'inventory', label: 'Auction Inventory', icon: Car },
    { id: 'calculator', label: 'Landed Cost Calculator', icon: Calculator },
  ];

  const clientNav = [
    { id: 'inventory', label: 'Auction Inventory', icon: Car },
    { id: 'bids', label: 'Bid Requests', icon: Gavel },
    { id: 'deposits', label: 'Deposit Ledger', icon: Wallet },
    { id: 'won', label: 'Won Vehicles', icon: Layers },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'shipments', label: 'Shipping & Docs', icon: Ship },
    { id: 'calculator', label: 'Cost Calculator', icon: Calculator },
    { id: 'watchlist', label: 'Watchlist', icon: Bookmark }
  ];

  const adminNav = [
    { id: 'inventory', label: '👁️ Dealer Catalog View', icon: Eye },
    { id: 'admin-dashboard', label: 'Operations Desk', icon: Shield },
    { id: 'admin-clients', label: 'Clients & KYC', icon: Users },
    { id: 'admin-bids', label: 'Bidding Desk', icon: Gavel },
    { id: 'admin-inventory', label: 'Feed & Lots', icon: Car },
    { id: 'admin-deposits', label: 'Deposit Ledger', icon: Wallet },
    { id: 'admin-invoices', label: 'Invoices', icon: FileText },
    { id: 'admin-shipments', label: 'Shipments', icon: Ship },
    { id: 'admin-integrations', label: 'Integrations', icon: Settings },
    { id: 'admin-audit', label: 'Audit Trail', icon: Activity },
    { id: 'admin-analytics', label: 'Analytics', icon: BarChart3 }
  ];

  const navItems = isAdmin ? adminNav : (isApprovedClient ? clientNav : publicNav);

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/95 backdrop-blur border-b border-slate-800">
      {/* Top corporate bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('inventory')}
              className="flex items-center gap-2.5 text-left focus:outline-none group"
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center font-bold text-slate-950 text-xl shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
                東
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-slate-100 flex items-center gap-1.5">
                  TOKYO GLOBAL <span className="text-amber-500">AUTO EXPORT</span>
                </span>
                <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                  B2B Japanese Vehicle Auction Portal &bull; Tokyo, Japan
                </span>
              </div>
            </button>
          </div>

          {/* Clock & Balance / Auth */}
          <div className="hidden md:flex items-center gap-4">
            <JstClock />

            {/* Client Available Deposit & Hold Indicator */}
            {isApprovedClient && balance && (
              <div
                onClick={() => onNavigate('deposits')}
                className="cursor-pointer flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
                title="Available Balance for Bidding"
              >
                <div>
                  <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Available Deposit</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    ¥{balance.availableBalanceJpy.toLocaleString()}
                  </div>
                </div>
                {balance.activeHoldsJpy > 0 && (
                  <div className="border-l border-slate-800 pl-2">
                    <div className="text-[9px] uppercase font-mono tracking-wider text-amber-500">Active Holds</div>
                    <div className="text-xs font-mono text-amber-400">
                      ¥{balance.activeHoldsJpy.toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User authenticated actions */}
            {user ? (
              <>
                {/* Role & Status Badge */}
                <div className="flex items-center gap-2">
                  {isAdmin ? (
                    <span className="px-2.5 py-1 rounded text-xs font-bold font-mono tracking-wider uppercase bg-red-950/80 text-red-300 border border-red-800">
                      ADMIN DESK
                    </span>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-mono tracking-wider uppercase border ${
                        user.status === 'approved'
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                          : 'bg-amber-950/80 text-amber-300 border-amber-800'
                      }`}
                    >
                      {user.status === 'approved' ? 'DEALER: APPROVED' : `STATUS: ${user.status}`}
                    </span>
                  )}
                </div>

                {/* Notification Bell */}
                <button
                  onClick={() => onNavigate('notifications')}
                  className="relative p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {/* User details & Logout */}
                <div className="flex items-center gap-3 border-l border-slate-800 pl-3">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-200 truncate max-w-[130px]">{user.fullName}</div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[130px]">{user.companyName || user.email}</div>
                  </div>
                  <button
                    onClick={logout}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-colors"
                    title="Sign out of portal"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              /* Public / Preview visitors */
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => onNavigate('login')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-400" /> Dealer Sign In
                </button>
                <button
                  onClick={() => onNavigate('register')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors shadow-md shadow-amber-500/20"
                >
                  Apply for Account
                </button>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Primary Sub-navigation bar */}
      <div className="hidden md:block bg-slate-900/80 border-t border-slate-800/80 px-4 sm:px-6 lg:px-8 overflow-x-auto scrollbar-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 py-1.5">
          <div className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Quick toggle indicator */}
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
            {isAdmin && (
              <span className="text-amber-400/90 font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Admin Console Linked
              </span>
            )}
            <span className="hidden lg:inline text-slate-400">
              License #301041908214 &bull; Tokyo Public Safety
            </span>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-t border-slate-800 px-4 py-4 space-y-3">
          {user ? (
            <div className="pb-3 border-b border-slate-800">
              <div className="text-sm font-bold text-slate-100">{user.fullName}</div>
              <div className="text-xs text-slate-400">{user.companyName || user.email} ({user.country})</div>
              {isApprovedClient && balance && (
                <div className="mt-2 p-2 rounded bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Available Deposit:</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    ¥{balance.availableBalanceJpy.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="pb-3 border-b border-slate-800 flex gap-2">
              <button
                onClick={() => {
                  onNavigate('login');
                  setMobileMenuOpen(false);
                }}
                className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  onNavigate('register');
                  setMobileMenuOpen(false);
                }}
                className="flex-1 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
              >
                Register
              </button>
            </div>
          )}

          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {user && (
            <div className="pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
