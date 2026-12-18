import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Sparkles } from 'lucide-react';
import { ApiError } from '../api/client';
import { GradientMeshBackdrop } from '../components/GradientMeshBackdrop';
import { AlertBox, BrandWordmark } from '../components/ui';
import { defaultHomePathForRole, useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer (Basic)', email: 'customer.basic@paylink.eg', tag: '5,000 EGP/day' },
  { label: 'Customer (Verified)', email: 'customer.verified@paylink.eg', tag: '30,000 EGP/day' },
  { label: 'Agent Terminal', email: 'agent@paylink.eg', tag: '40% commission' },
  { label: 'Support Ops', email: 'support@paylink.eg', tag: 'Lookup & Recon' },
  { label: 'Platform Admin', email: 'admin@paylink.eg', tag: 'Catalog & Fees' },
] as const;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      navigate(defaultHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(email: string) {
    setIdentifier(email);
    setPassword('PayLink@2026!');
    setError(null);
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative', backgroundColor: 'var(--color-canvas)' }}>
      <GradientMeshBackdrop height={380} />

      <header className="nav-bar-on-mesh">
        <div className="container row-between">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandWordmark />
          </Link>
          <Link to="/register" className="btn btn-secondary btn-sm">
            Create wallet
          </Link>
        </div>
      </header>

      <main
        className="container"
        style={{
          position: 'relative',
          zIndex: 5,
          paddingTop: 32,
          paddingBottom: 64,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 480px)',
          justifyContent: 'center',
        }}
      >
        <div className="card-feature-light stack-lg" style={{ boxShadow: 'var(--shadow-2)' }}>
          <div className="stack-sm">
            <div>
              <span className="pill-tag-soft">JWT Session Authentication</span>
            </div>
            <h1 className="display-lg">Sign in to PayLink</h1>
            <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
              Enter your registered email address or Egyptian mobile number (
              <span className="mono">+201XXXXXXXXX</span>).
            </p>
          </div>

          {error && (
            <AlertBox variant="error" title="Authentication failed">
              {error}
            </AlertBox>
          )}

          <form onSubmit={handleSubmit} className="stack-md">
            <div className="field">
              <label className="field-label" htmlFor="login-identifier">
                Email or Egyptian mobile
              </label>
              <input
                id="login-identifier"
                type="text"
                className="text-input"
                placeholder="customer.verified@paylink.eg or +201001234567"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="text-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary-pill"
              disabled={submitting}
              style={{ width: '100%', marginTop: 4 }}
            >
              <KeyRound size={16} />
              {submitting ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Seeded Demo Account Quick-Fill */}
          <div
            style={{
              paddingTop: 20,
              borderTop: '1px solid var(--color-hairline)',
            }}
            className="stack-sm"
          >
            <div
              className="caption"
              style={{
                color: 'var(--color-ink-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={14} color="#533afd" />
              <span>Quick-fill seeded demo credentials (password: PayLink@2026!)</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 12, padding: '6px 12px', minHeight: 32 }}
                  title={`${acc.email} (${acc.tag})`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="caption" style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
            New to PayLink?{' '}
            <Link to="/register" style={{ fontWeight: 400 }}>
              Register a Customer EGP wallet
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
