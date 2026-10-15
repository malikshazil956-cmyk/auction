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

function MainApp() {
  const { user, isLoading, hasAdmin, checkBootstrap } = useAuth();
  const [currentView, setCurrentView] = useState<string>('inventory');
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);

  // Fetch a sample lot ID for quick preview
  const handleSelectSampleLot = async () => {
    try {
      const res = await apiRequest<{ lots: any[] }>('/api/lots?limit=1');
      if (res.lots && res.lots.length > 0) {
        setSelectedLotId(res.lots[0].id);
        setCurrentView('lot-detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setCurrentView('inventory');
      }
    } catch {
      setCurrentView('inventory');
    }
  };

  const handleSelectLot = (lotId: string) => {
    setSelectedLotId(lotId);
    setCurrentView('lot-detail');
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
      return <Login onNavigate={(v) => setCurrentView(v)} />;
    }
    if (currentView === 'register') {
      return <Register onNavigate={(v) => setCurrentView(v)} />;
    }
    if (currentView === 'forgot-password') {
      return <ForgotPassword onNavigate={(v) => setCurrentView(v)} />;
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
          onBack={() => setCurrentView('inventory')}
          onNavigateToBids={() => setCurrentView('bids')}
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
      return <AdminDashboard onNavigate={(v) => setCurrentView(v)} />;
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
          onNavigateToInventory={() => setCurrentView('inventory')}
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
          onNavigateToInvoices={() => setCurrentView('invoices')}
          onNavigateToShipments={() => setCurrentView('shipments')}
          onNavigateToInventory={() => setCurrentView('inventory')}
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
          onNavigateToInventory={() => setCurrentView('inventory')}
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
        onNavigate={(v) => setCurrentView(v)}
        onSelectSampleLot={handleSelectSampleLot}
      />

      {/* Main Corporate Header */}
      <Navbar currentView={currentView} onNavigate={(v) => setCurrentView(v)} />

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
