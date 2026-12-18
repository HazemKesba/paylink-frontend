import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { UserRole } from './api/types';
import { AppShell } from './components/AppShell';
import { AuthProvider, defaultHomePathForRole, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PayBillsPage } from './pages/PayBillsPage';
import { RegisterPage } from './pages/RegisterPage';
import { SystemLabPage } from './pages/SystemLabPage';
import { TopUpPage } from './pages/TopUpPage';
import { WalletPage } from './pages/WalletPage';
import { AdminCatalogPage } from './pages/admin/AdminCatalogPage';
import { AdminFeesPage } from './pages/admin/AdminFeesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { SupportAccountsPage } from './pages/support/SupportAccountsPage';
import { SupportPaymentLookupPage } from './pages/support/SupportPaymentLookupPage';
import { SupportReconciliationPage } from './pages/support/SupportReconciliationPage';
import { SupportRefundsPage } from './pages/support/SupportRefundsPage';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-ink-mute)',
        }}
      >
        Restoring PayLink session…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={defaultHomePathForRole(user.role)} replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function AppIndexRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={defaultHomePathForRole(user.role)} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/app" element={<AppIndexRedirect />} />

          {/* Customer & Agent */}
          <Route
            path="/app/wallet"
            element={
              <ProtectedRoute allowedRoles={['Customer', 'Agent']}>
                <WalletPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/pay"
            element={
              <ProtectedRoute allowedRoles={['Customer', 'Agent']}>
                <PayBillsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/topup"
            element={
              <ProtectedRoute allowedRoles={['Customer', 'Agent']}>
                <TopUpPage />
              </ProtectedRoute>
            }
          />

          {/* Support Operations */}
          <Route
            path="/app/support/payments"
            element={
              <ProtectedRoute allowedRoles={['Support']}>
                <SupportPaymentLookupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/support/refunds"
            element={
              <ProtectedRoute allowedRoles={['Support']}>
                <SupportRefundsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/support/accounts"
            element={
              <ProtectedRoute allowedRoles={['Support']}>
                <SupportAccountsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/support/reconciliation"
            element={
              <ProtectedRoute allowedRoles={['Support']}>
                <SupportReconciliationPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Console */}
          <Route
            path="/app/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/admin/catalog"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminCatalogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/admin/fees"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminFeesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/admin/users"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />

          {/* System Health & Webhook Lab (all authenticated roles) */}
          <Route
            path="/app/system"
            element={
              <ProtectedRoute>
                <SystemLabPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
