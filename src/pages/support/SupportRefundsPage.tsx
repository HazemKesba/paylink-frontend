import { useState, type FormEvent } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type { RefundRequestResponse } from '../../api/types';
import { AlertBox, formatUtcTimestamp, PageHeader, StatusPill } from '../../components/ui';

export function SupportRefundsPage() {
  const [refundRequestId, setRefundRequestId] = useState('');
  const [decision, setDecision] = useState<'Approved' | 'Rejected'>('Approved');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RefundRequestResponse | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.reviewRefundRequest(refundRequestId.trim(), decision, reason.trim());
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Refund review failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="PATCH /support/refund-requests/{id}"
        title="Post-Completion Refund Review (FR-27)"
        subtitle="Approve or decline a Pending customer/agent refund request. Approval atomically transitions Completed → Refunded, reverses wallet funds, fee income, and agent commission."
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleSubmit} className="card-dashboard stack-md">
          <h2 className="heading-lg">Review Decision</h2>

          {error && (
            <AlertBox variant="error" title="Decision rejected">
              {error}
            </AlertBox>
          )}

          <div className="field">
            <label className="field-label" htmlFor="sup-refund-id">
              Refund Request UUID
            </label>
            <input
              id="sup-refund-id"
              type="text"
              className="text-input mono"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={refundRequestId}
              onChange={(e) => setRefundRequestId(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <span className="field-label">Decision</span>
            <div className="row-gap">
              <button
                type="button"
                className={`btn btn-sm ${decision === 'Approved' ? 'btn-primary-pill' : 'btn-ghost'}`}
                onClick={() => setDecision('Approved')}
              >
                <CheckCircle2 size={14} /> Approve &amp; Reverse Funds
              </button>
              <button
                type="button"
                className={`btn btn-sm ${decision === 'Rejected' ? 'btn-danger-outline' : 'btn-ghost'}`}
                onClick={() => setDecision('Rejected')}
              >
                <XCircle size={14} /> Reject Request
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sup-refund-reason">
              Mandatory Audit Reason
            </label>
            <textarea
              id="sup-refund-reason"
              className="textarea-input"
              placeholder="Document verification findings and justification for the audit log..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              maxLength={1000}
            />
          </div>

          <button type="submit" className="btn btn-primary-pill" disabled={busy}>
            <RotateCcw size={15} />
            {busy
              ? 'Applying atomic decision…'
              : decision === 'Approved'
                ? 'Approve Refund & Credit Wallet'
                : 'Reject Refund Request'}
          </button>
        </form>

        <div className="card-dashboard stack-md">
          <h2 className="heading-lg">Audit Confirmation</h2>
          {result ? (
            <div className="stack-md">
              <AlertBox
                variant={result.status === 'Approved' ? 'success' : 'info'}
                title={`Refund Request ${result.status}`}
              >
                {result.status === 'Approved'
                  ? 'Wallet charge, fee income, and any agent commission have been reversed atomically.'
                  : 'Refund request declined; original payment remains Completed with zero ledger mutations.'}
              </AlertBox>

              <div
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-hairline)',
                  padding: 16,
                }}
                className="stack-sm caption"
              >
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Refund Request ID</span>
                  <code className="mono">{result.refundRequestId}</code>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Payment UUID</span>
                  <code className="mono">{result.paymentId}</code>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Status</span>
                  <StatusPill label={result.status} />
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Resolved At</span>
                  <span>{formatUtcTimestamp(result.resolvedAt)}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="body-md" style={{ color: 'var(--color-ink-mute)' }}>
              Enter a Pending Refund Request UUID (submitted by a Customer or Agent on a Completed
              bill payment) to execute an atomic FR-27 reversal or decline.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
