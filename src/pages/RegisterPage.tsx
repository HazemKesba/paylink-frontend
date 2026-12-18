import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, UserPlus } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { RegisterResponse } from '../api/types';
import { GradientMeshBackdrop } from '../components/GradientMeshBackdrop';
import { AlertBox, BrandWordmark, Money, StatusPill } from '../components/ui';

const EGYPT_PHONE_REGEX = /^\+201[0125]\d{8}$/;

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('+2010');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<RegisterResponse | null>(null);

  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const phoneValid = EGYPT_PHONE_REGEX.test(phoneNumber.trim());

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!phoneValid) {
      setError('Mobile number must match E.164 Egyptian format: +201[0125]XXXXXXXX (13 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.register({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
        password,
      });
      setCreated(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative', backgroundColor: 'var(--color-canvas)' }}>
      <GradientMeshBackdrop height={380} />

      <header className="nav-bar-on-mesh">
        <div className="container row-between">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandWordmark />
          </Link>
          <Link to="/login" className="btn btn-secondary btn-sm">
            Sign in
          </Link>
        </div>
      </header>

      <main
        className="container"
        style={{
          position: 'relative',
          zIndex: 5,
          paddingTop: 28,
          paddingBottom: 64,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 520px)',
          justifyContent: 'center',
        }}
      >
        <div className="card-feature-light stack-lg" style={{ boxShadow: 'var(--shadow-2)' }}>
          {created ? (
            <div className="stack-md">
              <div className="row-between">
                <span className="pill-tag-soft">Wallet Provisioned</span>
                <StatusPill label={created.user.verificationLevel} tone="info" />
              </div>
              <h1 className="display-lg">Welcome to PayLink, {created.user.fullName}</h1>
              <AlertBox variant="success" title="Account and EGP wallet created">
                Your wallet has been initialized with zero ledger entries and a 5,000.00 EGP Basic
                daily payment limit.
              </AlertBox>

              <div
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-hairline)',
                  padding: 18,
                }}
                className="stack-sm"
              >
                <div className="row-between caption">
                  <span style={{ color: 'var(--color-ink-mute)' }}>User ID</span>
                  <span className="mono">{created.user.userId}</span>
                </div>
                <div className="row-between caption">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Wallet ID</span>
                  <span className="mono">{created.wallet.walletId}</span>
                </div>
                <div className="row-between caption">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Available Balance</span>
                  <Money amount={created.wallet.availableBalance} currency={created.wallet.currency} />
                </div>
                <div className="row-between caption">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Held Balance</span>
                  <Money amount={created.wallet.heldBalance} currency={created.wallet.currency} />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary-pill"
                onClick={() => navigate('/login')}
                style={{ width: '100%' }}
              >
                Proceed to Sign In <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="stack-sm">
                <div>
                  <span className="pill-tag-soft">POST /users/register</span>
                </div>
                <h1 className="display-lg">Create your EGP wallet</h1>
                <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
                  Automatically initializes a zero-balance Egyptian Pound wallet at the Basic tier
                  (5,000.00 EGP/day).
                </p>
              </div>

              {error && (
                <AlertBox variant="error" title="Registration rejected">
                  {error}
                </AlertBox>
              )}

              <form onSubmit={handleSubmit} className="stack-md">
                <div className="field">
                  <label className="field-label" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    className="text-input"
                    placeholder="Sara Ahmed"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="reg-phone">
                    <span>Egyptian Mobile Number (E.164)</span>
                    <span className="micro" style={{ color: phoneValid ? '#0e6245' : 'var(--color-ink-mute)' }}>
                      {phoneValid ? 'Valid format' : '+201[0125]XXXXXXXX'}
                    </span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    className="text-input mono"
                    placeholder="+201001234567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="reg-email">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    className="text-input"
                    placeholder="sara@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="reg-password">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    className="text-input"
                    placeholder="Minimum 8 chars (A-Z, a-z, 0-9)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                    {[
                      { ok: hasMinLen, text: '8+ chars' },
                      { ok: hasUpper, text: 'Uppercase' },
                      { ok: hasLower, text: 'Lowercase' },
                      { ok: hasDigit, text: 'Number' },
                    ].map((rule) => (
                      <span
                        key={rule.text}
                        className="micro"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: rule.ok ? '#0e6245' : 'var(--color-ink-mute)',
                        }}
                      >
                        <CheckCircle2 size={12} /> {rule.text}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary-pill"
                  disabled={submitting}
                  style={{ width: '100%', marginTop: 4 }}
                >
                  <UserPlus size={16} />
                  {submitting ? 'Creating account…' : 'Create EGP Wallet'}
                </button>
              </form>

              <div className="caption" style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
                Already registered? <Link to="/login">Sign in</Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
