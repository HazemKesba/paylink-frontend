import { useState, type FormEvent } from 'react';
import { UserCheck } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import { AlertBox, PageHeader } from '../../components/ui';

export function AdminUsersPage() {
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.verifyUser(userId.trim(), reason.trim());
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification upgrade failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="PATCH /users/{id}/verify"
        title="Upgrade Customer Verification Tier"
        subtitle="One-way Admin upgrade from Basic (5,000.00 EGP/day) to Verified (30,000.00 EGP/day). Blocked accounts cannot be upgraded until restored to active."
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleVerify} className="card-dashboard stack-md">
          <h2 className="heading-lg">Basic → Verified Upgrade</h2>

          {error && (
            <AlertBox variant="error" title="Upgrade rejected">
              {error}
            </AlertBox>
          )}

          <div className="field">
            <label className="field-label" htmlFor="adm-verify-id">
              Customer User UUID
            </label>
            <input
              id="adm-verify-id"
              type="text"
              className="text-input mono"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="adm-verify-reason">
              Mandatory Audit Reason / Reference Note
            </label>
            <textarea
              id="adm-verify-reason"
              className="textarea-input"
              placeholder="e.g., KYC review completed under reference VER-2026-1042"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              maxLength={1000}
            />
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={busy}>
            <UserCheck size={16} />
            {busy ? 'Upgrading customer tier…' : 'Upgrade to Verified (30,000 EGP/day)'}
          </button>
        </form>

        <div className="card-dashboard stack-md">
          <h2 className="heading-lg">Upgrade Result</h2>
          {result ? (
            <div className="stack-md">
              <AlertBox variant="success" title="Customer upgraded to Verified">
                Daily Africa/Cairo spending limit increased immediately to 30,000.00 EGP and
                recorded in the immutable audit log.
              </AlertBox>
              <pre
                className="mono"
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  border: '1px solid var(--color-hairline)',
                  borderRadius: 'var(--radius-md)',
                  padding: 14,
                  fontSize: 12,
                  overflowX: 'auto',
                  margin: 0,
                }}
              >
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          ) : (
            <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
              Single-payment limits (5.00 – 10,000.00 EGP) and velocity controls (5 payments / 60s)
              remain unchanged after verification.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
