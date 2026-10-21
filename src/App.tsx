import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DemoPreviewBar } from './components/DemoPreviewBar';
import { apiRequest } from './api/client';

// Auth Pages
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { PendingApproval } from './pages/auth/PendingApproval';
import { InitialAdminSetup } from './pages/auth/InitialAdminSetup';

// Client Pages
import { InventoryPage } from './pages/client/InventoryPage';
import { LotDetailPage } from './pages/client/LotDetailPage';
import { BidRequestsPage } from './pages/client/BidRequestsPage';
import { DepositsPage } from './pages/client/DepositsPage';
import { WonVehiclesPage } from './pages/client/WonVehiclesPage';
import { InvoicesPage } from './pages/client/InvoicesPage';
import { ShipmentsPage } from './pages/client/ShipmentsPage';
import { CostCalculatorPage } from './pages/client/CostCalculatorPage';
import { WatchlistPage } from './pages/client/WatchlistPage';
import { NotificationsPage } from './pages/client/NotificationsPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminClientsPage } from './pages/admin/AdminClientsPage';
import { AdminBidsPage } from './pages/admin/AdminBidsPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminDepositsPage } from './pages/admin/AdminDepositsPage';
import { AdminInvoicesPage } from './pages/admin/AdminInvoicesPage';
import { AdminShipmentsPage } from './pages/admin/AdminShipmentsPage';
import { AdminIntegrationsPage } from './pages/admin/AdminIntegrationsPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';

function getRouteFromLocation(): { view: string; lotId: string | null } {
  const path = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);

  if (path.startsWith('/lot/') || path.startsWith('/lots/')) {
    const parts = path.split('/');
    const lotId = parts[2];
    if (lotId) return { view: 'lot-detail', lotId };
  }

  if (searchParams.get('lotId')) {
    return { view: 'lot-detail', lotId: searchParams.get('lotId') };
  }

  if (path === '/inventory') return { view: 'inventory', lotId: null };
  if (path === '/calculator') return { view: 'calculator', lotId: null };
  if (path === '/login') return { view: 'login', lotId: null };
  if (path === '/register') return { view: 'register', lotId: null };
  if (path === '/forgot-password') return { view: 'forgot-password', lotId: null };
  if (path === '/bids') return { view: 'bids', lotId: null };
  if (path === '/deposits') return { view: 'deposits', lotId: null };
  if (path === '/won') return { view: 'won', lotId: null };
  if (path === '/invoices') return { view: 'invoices', lotId: null };
  if (path === '/shipments') return { view: 'shipments', lotId: null };
  if (path === '/watchlist') return { view: 'watchlist', lotId: null };
  if (path === '/notifications') return { view: 'notifications', lotId: null };

  if (path.startsWith('/admin')) {
    if (path === '/admin/clients') return { view: 'admin-clients', lotId: null };
    if (path === '/admin/bids') return { view: 'admin-bids', lotId: null };
    if (path === '/admin/inventory') return { view: 'admin-inventory', lotId: null };
    if (path === '/admin/deposits') return { view: 'admin-deposits', lotId: null };
    if (path === '/admin/invoices') return { view: 'admin-invoices', lotId: null };
    if (path === '/admin/shipments') return { view: 'admin-shipments', lotId: null };
    if (path === '/admin/integrations') return { view: 'admin-integrations', lotId: null };
    if (path === '/admin/audit') return { view: 'admin-audit', lotId: null };
    if (path === '/admin/analytics') return { view: 'admin-analytics', lotId: null };
    return { view: 'admin-dashboard', lotId: null };
  }

  return { view: 'inventory', lotId: null };
}

function getPathForRoute(view: string, lotId: string | null): string {
  if (view === 'lot-detail' && lotId) return `/lot/${lotId}`;
  if (view === 'inventory') return '/inventory';
  if (view === 'calculator') return '/calculator';
  if (view === 'login') return '/login';
  if (view === 'register') return '/register';
  if (view === 'forgot-password') return '/forgot-password';
  if (view === 'bids') return '/bids';
  if (view === 'deposits') return '/deposits';
  if (view === 'won') return '/won';
  if (view === 'invoices') return '/invoices';
  if (view === 'shipments') return '/shipments';
  if (view === 'watchlist') return '/watchlist';
  if (view === 'notifications') return '/notifications';

  if (view === 'admin-dashboard') return '/admin';
  if (view === 'admin-clients') return '/admin/clients';
  if (view === 'admin-bids') return '/admin/bids';
  if (view === 'admin-inventory') return '/admin/inventory';
  if (view === 'admin-deposits') return '/admin/deposits';
  if (view === 'admin-invoices') return '/admin/invoices';
  if (view === 'admin-shipments') return '/admin/shipments';
  if (view === 'admin-integrations') return '/admin/integrations';
  if (view === 'admin-audit') return '/admin/audit';
  if (view === 'admin-analytics') return '/admin/analytics';

  return '/inventory';
}

function MainApp() {
  const { user, isLoading, hasAdmin, checkBootstrap } = useAuth();
  const initialRoute = getRouteFromLocation();
  const [currentView, setCurrentView] = useState<string>(initialRoute.view);
  const [selectedLotId, setSelectedLotId] = useState<string | null>(initialRoute.lotId);

  const navigateTo = (view: string, lotId: string | null = null, pushState = true) => {
    setCurrentView(view);
    setSelectedLotId(lotId);
    if (pushState) {
      const newPath = getPathForRoute(view, lotId);
      if (window.location.pathname !== newPath) {
        window.history.pushState(null, '', newPath);
      }
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const route = getRouteFromLocation();
      setCurrentView(route.view);
      setSelectedLotId(route.lotId);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Fetch a sample lot ID for quick preview
  const handleSelectSampleLot = async () => {
    try {
      const res = await apiRequest<{ lots: any[] }>('/api/lots?limit=1');
      if (res.lots && res.lots.length > 0) {
        navigateTo('lot-detail', res.lots[0].id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigateTo('inventory');
      }
    } catch {
      navigateTo('inventory');
    }
  };

  const handleSelectLot = (lotId: string) => {
    navigateTo('lot-detail', lotId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center font-bold text-slate-950 text-2xl shadow-xl shadow-amber-500/20 mb-4 animate-pulse">
          東
        </div>
        <div className="text-sm font-mono text-slate-400">Synchronizing Tokyo Global Auto Export Security Layer...</div>
      </div>
    );
  }

  // First-time deployment: If no admin exists in DB, prompt InitialAdminSetup
  if (hasAdmin === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-between">
        <InitialAdminSetup onSuccess={async () => {
          await checkBootstrap();
          setCurrentView('inventory');
        }} />
        <Footer />
      </div>
    );
  }

  const renderContent = () => {
    // Auth specific views
    if (currentView === 'login') {
      return <Login onNavigate={(v) => navigateTo(v)} />;
    }
    if (currentView === 'register') {
      return <Register onNavigate={(v) => navigateTo(v)} />;
    }
    if (currentView === 'forgot-password') {
      return <ForgotPassword onNavigate={(v) => navigateTo(v)} />;
    }
    if (currentView === 'pending-approval') {
      return <PendingApproval />;
    }

    // Core Public & Dealer Views
    if (currentView === 'inventory') {
      return <InventoryPage onSelectLot={handleSelectLot} />;
    }

    if (currentView === 'lot-detail') {
      return selectedLotId ? (
        <LotDetailPage
          lotId={selectedLotId}
          onBack={() => navigateTo('inventory')}
          onNavigateToBids={() => navigateTo('bids')}
        />
      ) : (
        <InventoryPage onSelectLot={handleSelectLot} />
      );
    }

    if (currentView === 'calculator') {
      return <CostCalculatorPage />;
    }

    // Admin Operations Console
    if (currentView === 'admin-dashboard') {
      return <AdminDashboard onNavigate={(v) => navigateTo(v)} />;
    }
    if (currentView === 'admin-clients') {
      return <AdminClientsPage />;
    }
    if (currentView === 'admin-bids') {
      return <AdminBidsPage />;
    }
    if (currentView === 'admin-inventory') {
      return <AdminInventoryPage />;
    }
    if (currentView === 'admin-deposits') {
      return <AdminDepositsPage />;
    }
    if (currentView === 'admin-invoices') {
      return <AdminInvoicesPage />;
    }
    if (currentView === 'admin-shipments') {
      return <AdminShipmentsPage />;
    }
    if (currentView === 'admin-integrations') {
      return <AdminIntegrationsPage />;
    }
    if (currentView === 'admin-audit') {
      return <AdminAuditLogsPage />;
    }
    if (currentView === 'admin-analytics') {
      return <AdminAnalyticsPage />;
    }

    // Client Authenticated Views
    if (currentView === 'bids') {
      return (
        <BidRequestsPage
          onSelectLot={handleSelectLot}
          onNavigateToInventory={() => navigateTo('inventory')}
        />
      );
    }
    if (currentView === 'deposits') {
      return <DepositsPage />;
    }
    if (currentView === 'won') {
      return (
        <WonVehiclesPage
          onSelectLot={handleSelectLot}
          onNavigateToInvoices={() => navigateTo('invoices')}
          onNavigateToShipments={() => navigateTo('shipments')}
          onNavigateToInventory={() => navigateTo('inventory')}
        />
      );
    }
    if (currentView === 'invoices') {
      return <InvoicesPage />;
    }
    if (currentView === 'shipments') {
      return <ShipmentsPage />;
    }
    if (currentView === 'watchlist') {
      return (
        <WatchlistPage
          onSelectLot={handleSelectLot}
          onNavigateToInventory={() => navigateTo('inventory')}
        />
      );
    }
    if (currentView === 'notifications') {
      return <NotificationsPage />;
    }

    // Default fallback
    return <InventoryPage onSelectLot={handleSelectLot} />;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-amber-500 selection:text-slate-950">
      {/* Design Review Demo Bar */}
      <DemoPreviewBar
        currentView={currentView}
        onNavigate={(v) => navigateTo(v)}
        onSelectSampleLot={handleSelectSampleLot}
      />

      {/* Main Corporate Header */}
      <Navbar currentView={currentView} onNavigate={(v) => navigateTo(v)} />

      {/* Main Viewport */}
      <main className="flex-1 pb-16">{renderContent()}</main>

      {/* Corporate Footer */}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <MainApp />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
