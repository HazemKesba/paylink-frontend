import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  FileSpreadsheet,
  LogOut,
  Menu,
  Percent,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandWordmark, StatusPill } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Wallet;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const isCustomer = user.role === 'Customer';
  const isAgent = user.role === 'Agent';
  const isSupport = user.role === 'Support';
  const isAdmin = user.role === 'Admin';

  const sections: Array<{ title: string; items: NavItem[] }> = [];

  if (isCustomer || isAgent) {
    sections.push({
      title: isAgent ? 'Agent Terminal' : 'Wallet & Billing',
      items: [
        { to: '/app/wallet', label: 'Wallet & Ledger', icon: Wallet },
        { to: '/app/pay', label: isAgent ? 'Pay Bill for Customer' : 'Pay Utility Bills', icon: ReceiptText },
        {
          to: '/app/topup',
          label: isAgent ? 'Agent Cash Top-Up' : 'Card Top-Up',
          icon: CreditCard,
        },
      ],
    });
  }

  if (isSupport) {
    sections.push({
      title: 'Support Operations',
      items: [
        { to: '/app/support/payments', label: 'Payment Lookup', icon: Search },
        { to: '/app/support/refunds', label: 'Refund Review (FR-27)', icon: RotateCcw },
        { to: '/app/support/accounts', label: 'Account Controls', icon: ShieldAlert },
        { to: '/app/support/reconciliation', label: 'Reconciliation', icon: FileSpreadsheet },
      ],
    });
  }

  if (isAdmin) {
    sections.push({
      title: 'Administration',
      items: [
        { to: '/app/admin/reports', label: 'Daily Totals (FR-28)', icon: BarChart3 },
        { to: '/app/admin/catalog', label: 'Biller Catalog', icon: Building2 },
        { to: '/app/admin/fees', label: 'Fees & Promotions', icon: Percent },
        { to: '/app/admin/users', label: 'Verify Customers', icon: UserCheck },
      ],
    });
  }

  sections.push({
    title: 'Platform',
    items: [{ to: '/app/system', label: 'Health & Webhooks', icon: Activity }],
  });

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(13, 37, 61, 0.45)',
            zIndex: 50,
          }}
        />
      )}

      {/* Deep Navy (#1c1e54) Dark-App Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="row-between" style={{ padding: '4px 8px' }}>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandWordmark light />
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="app-sidebar-nav" aria-label="Console navigation">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="sidebar-section-label">{section.title}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Signed-in Profile Footer */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: 14,
            marginTop: 14,
          }}
          className="stack-sm"
        >
          <div style={{ padding: '0 8px' }}>
            <div style={{ fontSize: 14, fontWeight: 400, color: '#ffffff' }}>{user.fullName}</div>
            <div className="micro" style={{ color: 'rgba(255,255,255,0.65)', wordBreak: 'break-all' }}>
              {user.email}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              <span
                className="micro-cap"
                style={{
                  background: 'rgba(185,185,249,0.2)',
                  color: '#b9b9f9',
                  padding: '3px 8px',
                  borderRadius: 9999,
                }}
              >
                {user.role}
              </span>
              <span
                className="micro-cap"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#ffffff',
                  padding: '3px 8px',
                  borderRadius: 9999,
                }}
              >
                {user.verificationLevel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-on-dark btn-sm"
            style={{ width: '100%', marginTop: 6 }}
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="app-main">
        <header className="app-topbar">
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              style={{ padding: '6px 10px' }}
            >
              <Menu size={18} />
            </button>
            <div className="caption" style={{ color: 'var(--color-ink-mute)' }}>
              Signed in as <strong style={{ color: 'var(--color-ink)', fontWeight: 500 }}>{user.fullName}</strong>
              {' · '}
              <span className="mono">{user.userId.slice(0, 8)}…</span>
            </div>
          </div>

          <div className="row-gap">
            {user.isBlocked ? (
              <StatusPill
                label={user.blockedUntil ? 'Velocity Blocked' : 'Manually Blocked'}
                tone="err"
              />
            ) : (
              <StatusPill label="Account Active" tone="ok" />
            )}
            <button
              type="button"
              onClick={() => void refreshUser()}
              className="btn btn-ghost btn-sm"
              title="Refresh live /auth/me profile"
            >
              Sync Profile
            </button>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
