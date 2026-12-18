import { ShieldCheck, Zap, Droplets, Smartphone } from 'lucide-react';
import { Money, StatusPill } from './ui';

/**
 * Signature Stripi-inspired multi-layer composited product UI mockup (DESIGN.md):
 * Deep navy (#1c1e54) ledger/API console on the left, live EGP tabular wallet
 * table center/right, and a compact settlement metric card — all framed with
 * subtle Level 2 shadows above the gradient mesh.
 */
export function CompositedHeroMockup() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1.35fr)',
        gap: 18,
        alignItems: 'stretch',
      }}
      className="hero-composite-grid"
    >
      {/* Left: Deep-Navy Faux Console / Ledger Panel */}
      <div
        style={{
          backgroundColor: 'var(--color-brand-dark-900)',
          color: '#ffffff',
          borderRadius: 'var(--radius-lg)',
          padding: '22px',
          boxShadow: 'var(--shadow-2)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 16,
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div>
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '9999px',
                  backgroundColor: 'var(--color-ruby)',
                }}
              />
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '9999px',
                  backgroundColor: 'var(--color-magenta)',
                }}
              />
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '9999px',
                  backgroundColor: 'var(--color-primary-soft)',
                }}
              />
            </div>
            <span className="micro-cap mono" style={{ color: 'rgba(255,255,255,0.65)' }}>
              POST /payments
            </span>
          </div>

          <pre
            className="mono"
            style={{
              margin: 0,
              fontSize: 12,
              lineHeight: 1.65,
              color: 'rgba(255,255,255,0.88)',
              overflowX: 'auto',
            }}
          >
            <code>{`{
  "idempotencyKey": "pay-ec-9821f",
  "biller": "ELECTROCO",
  "customerIdentifier": "MTR-1001",
  "billAmount": "350.00",
  "serviceFee": "2.50",
  "totalAmount": "352.50",
  "currency": "EGP",
  "status": "Completed"
}`}</code>
          </pre>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#b9b9f9' }}>
            <ShieldCheck size={14} /> DECIMAL(19,2) • ROUND_HALF_UP
          </span>
          <span className="mono tnum" style={{ fontSize: 12, color: '#ffffff' }}>
            201 Created · 42ms
          </span>
        </div>
      </div>

      {/* Right: Floating White Wallet + Tabular Activity Mockup */}
      <div className="card-dashboard-mockup" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="row-between">
          <div>
            <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
              EGP LEDGER WALLET
            </div>
            <div className="display-md tnum" style={{ marginTop: 4 }}>
              <Money amount="14850.00" />
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
              HELD IN FLIGHT
            </div>
            <div className="heading-sm tnum" style={{ marginTop: 4, color: 'var(--color-ink-secondary)' }}>
              <Money amount="101.50" />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Biller</th>
                <th>State</th>
                <th className="text-right">Fee</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Zap size={14} color="#533afd" /> ElectroCo
                  </span>
                </td>
                <td>
                  <StatusPill label="Completed" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="2.50" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="352.50" />
                </td>
              </tr>
              <tr>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Droplets size={14} color="#665efd" /> AquaCo
                  </span>
                </td>
                <td>
                  <StatusPill label="Completed" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="2.50" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="202.50" />
                </td>
              </tr>
              <tr>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Smartphone size={14} color="#ea2261" /> TopUpNet
                  </span>
                </td>
                <td>
                  <StatusPill label="SentToBiller" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="1.50" />
                </td>
                <td className="text-right body-tabular">
                  <Money amount="101.50" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="row-between caption" style={{ color: 'var(--color-ink-mute)' }}>
          <span>Agent commission rate: 40% of service fee</span>
          <span className="tnum" style={{ color: 'var(--color-ink)' }}>
            100+ TPS sustained
          </span>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .hero-composite-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
