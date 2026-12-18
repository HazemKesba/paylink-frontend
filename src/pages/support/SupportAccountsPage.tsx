import { useState, type FormEvent } from 'react';
import { Lock, ShieldAlert, Unlock } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import { AlertBox, PageHeader } from '../../components/ui';

export function SupportAccountsPage() {
  const [userId, setUserId] = useState('');
  const [action, setAction] = useState<'block' | 'unblock'>('block');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res =
        action === 'block'
          ? await api.blockUser(userId.trim(), reason.trim())
          : await api.unblockUser(userId.trim(), reason.trim());
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Failed to ${action} account`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="PATCH /users/{id}/block · /unblock"
        title="Customer Account Block Controls"
        subtitle="Manually suspend suspicious accounts (persistent until unblocked) or clear both manual and 10-minute velocity blocks with full audit logging."
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleSubmit} className="card-dashboard stack-md">
          <h2 className="heading-lg">Account Status Action</h2>

          {error && (
            <AlertBox variant="error" title="Action rejected">
              {error}
            </AlertBox>
          )}

          <div className="field">
            <span className="field-label">Operation</span>
            <div className="row-gap">
              <button
                type="button"
                className={`btn btn-sm ${action === 'block' ? 'btn-danger-outline' : 'btn-ghost'}`}
                onClick={() => setAction('block')}
              >
                <Lock size={14} /> Manual Block Account
              </button>
              <button
                type="button"
                className={`btn btn-sm ${action === 'unblock' ? 'btn-primary-pill' : 'btn-ghost'}`}
                onClick={() => setAction('unblock')}
              >
                <Unlock size={14} /> Unblock Account
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sup-acct-id">
              Target User UUID
            </label>
            <input
              id="sup-acct-id"
              type="text"
              className="text-input mono"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sup-acct-reason">
              Mandatory Audit Reason
            </label>
            <textarea
              id="sup-acct-reason"
              className="textarea-input"
              placeholder={
                action === 'block'
                  ? 'e.g., Suspicious burst activity escalated by fraud monitoring...'
                  : 'e.g., Customer identity verified over support ticket #4412...'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              maxLength={1000}
            />
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={busy}>
            <ShieldAlert size={15} />
            {busy
              ? 'Updating account status…'
              : action === 'block'
                ? 'Apply Manual Block'
                : 'Clear Block & Restore Active'}
          </button>
        </form>

        <div className="card-dashboard stack-md">
          <h2 className="heading-lg">API Response &amp; Policy</h2>
          {result ? (
            <div className="stack-md">
              <AlertBox
                variant="success"
                title={action === 'block' ? 'Account manually blocked' : 'Account restored to active'}
              >
                Audit record written under your Support Employee credentials.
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
            <div className="stack-sm caption" style={{ color: 'var(--color-ink-mute)' }}>
              <p className="body-md">
                Blocked customers keep read-only access to their wallet balance and history, while
                all outgoing payments and top-ups are blocked.
              </p>
              <p>
                • In-flight held funds remain untouched until biller callbacks or reconciliation
                complete.
                <br />• Unblocking clears both manual blocks and active 10-minute velocity locks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
