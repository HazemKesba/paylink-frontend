import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Globe,
  Lock,
  RefreshCw,
  Shield,
  Smartphone,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import type { HealthResponse } from '../api/types';
import { CompositedHeroMockup } from '../components/CompositedHeroMockup';
import { GradientMeshBackdrop } from '../components/GradientMeshBackdrop';
import { BrandWordmark, StatusPill } from '../components/ui';
import { defaultHomePathForRole, useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) setHealthError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const consolePath = user ? defaultHomePathForRole(user.role) : '/login';

  return (
    <div style={{ backgroundColor: 'var(--color-canvas)', minHeight: '100vh' }}>
      {/* Upper-third atmospheric SVG Gradient Mesh Hero (DESIGN.md non-negotiable) */}
      <section className="hero-mesh-section">
        <GradientMeshBackdrop height={590} />

        {/* nav-bar-on-mesh */}
        <header className="nav-bar-on-mesh">
          <div className="container row-between">
            <Link to="/" style={{ textDecoration: 'none' }}>
              <BrandWordmark />
            </Link>

            <nav
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                fontSize: 15,
                color: 'var(--color-ink)',
              }}
              aria-label="Primary navigation"
            >
              <a href="#billers" style={{ color: 'var(--color-ink)' }}>
                Billers
              </a>
              <a href="#architecture" style={{ color: 'var(--color-ink)' }}>
                Ledger
              </a>
              <a href="#tiers" style={{ color: 'var(--color-ink)' }}>
                Tiers & Fees
              </a>
              <a
                href="http://localhost:3000/api/docs"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--color-ink)' }}
              >
                Swagger API
              </a>
            </nav>

            <div className="row-gap">
              {health ? (
                <StatusPill label={`API ${health.status.toUpperCase()} · DB ${health.database}`} tone="ok" />
              ) : healthError ? (
                <StatusPill label="API Offline" tone="err" />
              ) : (
                <StatusPill label="Checking API…" tone="neutral" />
              )}

              {user ? (
                <Link to={consolePath} className="btn btn-primary-pill btn-sm">
                  Open Console <ArrowRight size={15} />
                </Link>
              ) : (
                <>
                  <Link to="/login" style={{ color: 'var(--color-ink)', fontSize: 15, padding: '0 6px' }}>
                    Sign in
                  </Link>
                  <Link to="/register" className="btn btn-primary-pill btn-sm">
                    Create wallet <ArrowRight size={15} />
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero Copy + Composited Dashboard Mockup */}
        <div className="container" style={{ position: 'relative', zIndex: 5, paddingTop: 48 }}>
          <div style={{ maxWidth: 740, marginBottom: 40 }} className="stack-md">
            <div>
              <span className="pill-tag-soft">Egyptian EGP Financial Infrastructure</span>
            </div>
            <h1 className="display-xxl">
              Exact-decimal bill payments built for zero double-charges.
            </h1>
            <p className="body-lg" style={{ color: 'var(--color-ink-secondary)', maxWidth: 620 }}>
              PayLink connects customers, shop agents, support teams, and Egyptian utilities through
              an immutable append-only EGP ledger, atomic wallet holds, isolated biller protocols,
              and deterministic nightly settlement reconciliation.
            </p>
            <div className="row-gap" style={{ paddingTop: 8 }}>
              <Link to={user ? consolePath : '/login'} className="btn btn-primary-pill">
                {user ? 'Go to Workspace' : 'Launch PayLink Console'} <ArrowRight size={16} />
              </Link>
              {!user && (
                <Link to="/register" className="btn btn-secondary">
                  Register EGP Wallet
                </Link>
              )}
            </div>
          </div>

          <CompositedHeroMockup />
        </div>
      </section>

      {/* Band 2: Canvas-Soft Biller Protocol Isolation */}
      <section
        id="billers"
        style={{
          backgroundColor: 'var(--color-canvas-soft)',
          padding: '80px 0',
          borderTop: '1px solid var(--color-hairline)',
          borderBottom: '1px solid var(--color-hairline)',
        }}
      >
        <div className="container stack-lg">
          <div style={{ maxWidth: 640 }} className="stack-sm">
            <div>
              <span className="pill-tag-soft">Isolated Biller Adapters</span>
            </div>
            <h2 className="display-xl">One canonical flow across every utility protocol.</h2>
            <p className="body-lg" style={{ color: 'var(--color-ink-mute)' }}>
              Each biller runs behind an isolated adapter with a strict 10-second timeout budget. An
              outage in electricity never delays water or mobile top-ups.
            </p>
          </div>

          <div className="grid-4">
            {[
              {
                icon: Zap,
                name: 'ElectroCo',
                category: 'Electricity · REST/JSON v2',
                fee: '2.50 EGP fixed fee',
                desc: 'Fast synchronous JSON API with piaster conversion, request signing, and instant meter inquiry.',
              },
              {
                icon: Droplets,
                name: 'AquaCo',
                category: 'Water · SOAP/XML',
                fee: '2.50 EGP fixed fee',
                desc: 'XML protocol adapter with overpayment rejection mapping and automatic hold release on refusal.',
              },
              {
                icon: Smartphone,
                name: 'TopUpNet',
                category: 'Mobile · Async + HMAC',
                fee: '1.5% (1.00 EGP floor)',
                desc: 'Asynchronous acceptance with HMAC-SHA256 authenticated callbacks and duplicate replay protection.',
              },
              {
                icon: Globe,
                name: 'NetCo',
                category: 'Internet · Batch / Tiered',
                fee: '2.00 / 4.00 EGP tiered',
                desc: 'Configurable tiered fee schedule (≤ 200 EGP vs > 200 EGP) and full settlement CSV/JSON reconciliation.',
              },
            ].map((item) => (
              <div key={item.name} className="card-feature-light stack-sm" style={{ padding: 24 }}>
                <div className="row-between">
                  <item.icon size={20} color="#533afd" />
                  <span className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                    {item.category}
                  </span>
                </div>
                <h3 className="heading-lg" style={{ marginTop: 6 }}>
                  {item.name}
                </h3>
                <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
                  {item.desc}
                </p>
                <div
                  className="caption tnum"
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid var(--color-hairline)',
                    color: 'var(--color-ink)',
                  }}
                >
                  {item.fee}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: Warm Cream Interlude (DESIGN.md card-cream-band) */}
      <section id="architecture" style={{ padding: '80px 0' }}>
        <div className="container">
          <div className="card-cream-band">
            <div className="grid-2" style={{ alignItems: 'center', gap: 36 }}>
              <div className="stack-md">
                <div>
                  <span
                    className="micro-cap"
                    style={{
                      color: 'var(--color-lemon)',
                      letterSpacing: '0.6px',
                    }}
                  >
                    FINANCIAL CORRECTNESS UNDER FAILURE
                  </span>
                </div>
                <h2 className="display-lg">
                  Append-only EGP accounting with zero automatic blind refunds.
                </h2>
                <p className="body-md" style={{ color: 'var(--color-ink-secondary)' }}>
                  Every deposit, hold, settlement, service fee, agent commission, and reversal is
                  written as an immutable ledger row. When a live biller times out at 10 seconds,
                  funds stay safely in <strong style={{ fontWeight: 500 }}>Unknown</strong> held
                  balance until scheduled 1/5/15-minute re-queries, signed callbacks, or nightly
                  settlement files establish certainty.
                </p>
              </div>

              <div className="stack-sm">
                {[
                  {
                    icon: Lock,
                    title: 'Mandatory Idempotency Keys',
                    text: 'Duplicate payment retries return the exact original outcome; conflicting payloads are blocked with 409 Conflict.',
                  },
                  {
                    icon: RefreshCw,
                    title: '1 / 5 / 15m Scheduled ReQuery & Reconciliation',
                    text: 'Uncertain outcomes reconcile deterministically against biller CSV/JSON settlement files with Support discrepancy reporting.',
                  },
                  {
                    icon: Shield,
                    title: 'Least-Privilege RBAC & Immutable Audit Trail',
                    text: 'Dedicated Customer, Agent, Support, and Admin roles with 100% redaction-safe audit logging.',
                  },
                ].map((f) => (
                  <div
                    key={f.title}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.72)',
                      borderRadius: 'var(--radius-md)',
                      padding: 16,
                      display: 'flex',
                      gap: 12,
                      alignItems: 'flex-start',
                    }}
                  >
                    <f.icon size={18} color="#9b6829" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{f.title}</div>
                      <div className="caption" style={{ color: 'var(--color-ink-secondary)', marginTop: 2 }}>
                        {f.text}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Verification Tiers & Roles (card-pricing + card-pricing-featured #1c1e54) */}
      <section
        id="tiers"
        style={{
          backgroundColor: 'var(--color-canvas-soft)',
          padding: '80px 0',
          borderTop: '1px solid var(--color-hairline)',
        }}
      >
        <div className="container stack-lg">
          <div style={{ maxWidth: 640 }} className="stack-sm">
            <div>
              <span className="pill-tag-soft">Account Tiers & Commercial Terms</span>
            </div>
            <h2 className="display-xl">Transparent daily limits in Africa/Cairo time.</h2>
            <p className="body-lg" style={{ color: 'var(--color-ink-mute)' }}>
              Single-payment bounds of 5.00 to 10,000.00 EGP and 5-payments-per-60-seconds velocity
              protection apply uniformly across wallets.
            </p>
          </div>

          <div className="grid-3">
            {/* Standard Basic Tier */}
            <div className="card-pricing">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                CUSTOMER DEFAULT
              </div>
              <h3 className="heading-lg" style={{ marginTop: 8 }}>
                Basic Wallet
              </h3>
              <div className="display-md tnum" style={{ marginTop: 14 }}>
                5,000.00 EGP <span className="caption" style={{ color: 'var(--color-ink-mute)' }}>/ day</span>
              </div>
              <p className="body-md" style={{ color: 'var(--color-ink-mute)', marginTop: 12 }}>
                Provisioned automatically upon registration with 0.00 EGP initial balance and instant
                card top-up support.
              </p>
              <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: '20px 0 28px', flex: 1 }}>
                {[
                  'Simulated card wallet top-ups (0.00 EGP fee)',
                  'Live bill inquiry & upfront fee preview',
                  'Full ledger transaction history & FR-27 refunds',
                ].map((pt) => (
                  <li key={pt} style={{ display: 'flex', gap: 8, fontSize: 14 }}>
                    <CheckCircle2 size={16} color="#533afd" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn btn-secondary" style={{ width: '100%' }}>
                Register Basic Account
              </Link>
            </div>

            {/* Featured Inverted Dark Tier (#1c1e54 per DESIGN.md card-pricing-featured) */}
            <div className="card-pricing-featured">
              <div className="micro-cap" style={{ color: 'var(--color-primary-subdued)' }}>
                ADMIN-VERIFIED TIER
              </div>
              <h3 className="heading-lg" style={{ marginTop: 8, color: '#ffffff' }}>
                Verified Wallet
              </h3>
              <div className="display-md tnum" style={{ marginTop: 14, color: '#ffffff' }}>
                30,000.00 EGP{' '}
                <span className="caption" style={{ color: 'rgba(255,255,255,0.68)' }}>
                  / day
                </span>
              </div>
              <p className="body-md" style={{ color: 'rgba(255,255,255,0.78)', marginTop: 12 }}>
                One-way Admin-audited verification upgrade unlocking 6× daily utility payment
                capacity immediately.
              </p>
              <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: '20px 0 28px', flex: 1 }}>
                {[
                  'Immediate 30,000.00 EGP Africa/Cairo daily cap',
                  '5.00 – 10,000.00 EGP per-payment protection',
                  'Immutable Admin audit trail on upgrade',
                ].map((pt) => (
                  <li
                    key={pt}
                    style={{ display: 'flex', gap: 8, fontSize: 14, color: 'rgba(255,255,255,0.92)' }}
                  >
                    <CheckCircle2 size={16} color="#f96bee" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link to="/login" className="btn btn-primary-pill" style={{ width: '100%' }}>
                Sign in with Demo Accounts
              </Link>
            </div>

            {/* Agent Terminal Tier */}
            <div className="card-pricing">
              <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                SHOP TERMINAL
              </div>
              <h3 className="heading-lg" style={{ marginTop: 8 }}>
                PayLink Agent
              </h3>
              <div className="display-md tnum" style={{ marginTop: 14 }}>
                40% <span className="caption" style={{ color: 'var(--color-ink-mute)' }}>fee commission</span>
              </div>
              <p className="body-md" style={{ color: 'var(--color-ink-mute)', marginTop: 12 }}>
                Accept cash wallet deposits and pay bills on behalf of walk-in customers with
                automatic commission credits.
              </p>
              <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: '20px 0 28px', flex: 1 }}>
                {[
                  '30,000.00 EGP daily agent funding limit',
                  'Cash top-up terminal for Customer UUIDs',
                  '40% commission credited upon Completed state',
                ].map((pt) => (
                  <li key={pt} style={{ display: 'flex', gap: 8, fontSize: 14 }}>
                    <CheckCircle2 size={16} color="#533afd" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link to="/login" className="btn btn-secondary" style={{ width: '100%' }}>
                Open Agent Terminal
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* footer-light (DESIGN.md) */}
      <footer
        style={{
          backgroundColor: 'var(--color-canvas)',
          color: 'var(--color-ink-mute)',
          padding: '64px 24px',
          borderTop: '1px solid var(--color-hairline)',
        }}
      >
        <div className="container">
          <div className="grid-4" style={{ marginBottom: 40 }}>
            <div className="stack-sm">
              <BrandWordmark />
              <p className="caption" style={{ color: 'var(--color-ink-mute)', margin: '8px 0 0' }}>
                Egyptian EGP digital wallet & utility bill-payment platform.
              </p>
            </div>
            <div className="stack-sm">
              <div style={{ color: 'var(--color-ink)', fontWeight: 500, fontSize: 13 }}>
                Customer & Agent
              </div>
              <Link to="/login" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Sign in
              </Link>
              <Link to="/register" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Register wallet
              </Link>
              <Link to="/app/pay" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Pay utility bills
              </Link>
            </div>
            <div className="stack-sm">
              <div style={{ color: 'var(--color-ink)', fontWeight: 500, fontSize: 13 }}>
                Operations
              </div>
              <Link to="/app/support/payments" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Support Investigation
              </Link>
              <Link
                to="/app/support/reconciliation"
                className="caption"
                style={{ color: 'var(--color-ink-mute)' }}
              >
                Settlement Reconciliation
              </Link>
              <Link to="/app/admin/reports" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Admin Daily Totals
              </Link>
            </div>
            <div className="stack-sm">
              <div style={{ color: 'var(--color-ink)', fontWeight: 500, fontSize: 13 }}>
                Developer API
              </div>
              <a
                href="http://localhost:3000/api/docs"
                target="_blank"
                rel="noreferrer"
                className="caption"
                style={{ color: 'var(--color-ink-mute)' }}
              >
                Swagger UI (localhost:3000)
              </a>
              <Link to="/app/system" className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                Health & Webhook Lab
              </Link>
            </div>
          </div>

          <div
            className="row-between caption"
            style={{
              paddingTop: 24,
              borderTop: '1px solid var(--color-hairline)',
              color: 'var(--color-ink-mute)',
            }}
          >
            <span>© 2026 PayLink Egypt · Exact DECIMAL(19,2) EGP Ledger</span>
            <span>Africa/Cairo Settlement Calendar</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
