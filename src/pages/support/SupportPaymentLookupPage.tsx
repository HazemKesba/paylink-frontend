import { useState, type FormEvent } from 'react';
import { Bell, Clock, Database, Search, Server } from 'lucide-react';
import { api, ApiError } from '../../api/client';
import type { SupportPaymentLookupResponse } from '../../api/types';
import {
  AlertBox,
  formatUtcTimestamp,
  Money,
  PageHeader,
  StatusPill,
} from '../../components/ui';

export function SupportPaymentLookupPage() {
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SupportPaymentLookupResponse | null>(null);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    if (!reference.trim()) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await api.lookupSupportPayment(reference.trim());
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Payment lookup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="GET /support/payments/{reference}"
        title="Payment Lifecycle Investigation"
        subtitle="Read-only Support lookup by exact PayLink reference (PAY-YYYYMMDD-NNNN). Every lookup writes an immutable SupportLookup audit record and redacts credentials/secrets."
      />

      <form onSubmit={handleLookup} className="card-dashboard">
        <div className="row-gap" style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: 1, minWidth: 260 }}>
            <label className="field-label" htmlFor="support-pay-ref">
              Exact PayLink Payment Reference
            </label>
            <input
              id="support-pay-ref"
              type="text"
              className="text-input mono"
              placeholder="PAY-20261218-0001"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary-pill" disabled={loading}>
            <Search size={15} />
            {loading ? 'Investigating…' : 'Lookup Payment'}
          </button>
        </div>
      </form>

      {error && (
        <AlertBox variant="error" title="Lookup failed">
          {error}
        </AlertBox>
      )}

      {data && (
        <div className="stack-lg">
          {/* Payment Summary */}
          <div className="card-dashboard stack-md">
            <div className="row-between">
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  PAYMENT SUMMARY
                </div>
                <h2 className="display-md mono" style={{ marginTop: 4 }}>
                  {data.payment.paymentReference}
                </h2>
              </div>
              <StatusPill label={data.payment.status} />
            </div>

            {data.payment.failureReason && (
              <AlertBox variant="warn" title="Failure / Rejection Reason">
                {data.payment.failureReason}
              </AlertBox>
            )}

            <div className="grid-4">
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  BILL AMOUNT
                </div>
                <div className="heading-md tnum" style={{ marginTop: 4 }}>
                  <Money amount={data.payment.billAmount} />
                </div>
              </div>
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  SERVICE FEE
                </div>
                <div className="heading-md tnum" style={{ marginTop: 4 }}>
                  <Money amount={data.payment.serviceFee} />
                </div>
              </div>
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  AGENT COMMISSION
                </div>
                <div className="heading-md tnum" style={{ marginTop: 4 }}>
                  <Money amount={data.payment.agentCommission} />
                </div>
              </div>
              <div>
                <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
                  TOTAL AMOUNT
                </div>
                <div className="heading-md tnum" style={{ marginTop: 4 }}>
                  <Money amount={data.payment.totalAmount} />
                </div>
              </div>
            </div>

            <div
              className="grid-2 caption"
              style={{
                borderTop: '1px solid var(--color-hairline)',
                paddingTop: 14,
                color: 'var(--color-ink-secondary)',
              }}
            >
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Payment UUID: </span>
                <code className="mono">{data.payment.paymentId}</code>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Customer ID: </span>
                <code className="mono">{data.payment.customerId}</code>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Customer Identifier: </span>
                <code className="mono">{data.payment.customerIdentifier}</code>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Agent ID: </span>
                <code className="mono">{data.payment.agentId ?? 'Direct Customer'}</code>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Retry Count / Next Retry: </span>
                <span className="tnum">
                  {data.payment.retryCount} · {formatUtcTimestamp(data.payment.nextRetryAt)}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--color-ink-mute)' }}>Created / Updated: </span>
                <span>
                  {formatUtcTimestamp(data.payment.createdAt)} →{' '}
                  {formatUtcTimestamp(data.payment.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Biller Exchange Attempts (shows raw biller error codes for Support) */}
          <div className="card-dashboard stack-md">
            <div className="row-gap">
              <Server size={18} color="#533afd" />
              <h3 className="heading-lg">Biller Exchange Attempts ({data.billerAttempts.length})</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Attempt #</th>
                    <th>Outcome</th>
                    <th>Biller Transaction ID</th>
                    <th>Raw Error Code</th>
                    <th>Attempted At</th>
                  </tr>
                </thead>
                <tbody>
                  {data.billerAttempts.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
                        No outbound biller attempts recorded (e.g., rejected pre-dispatch).
                      </td>
                    </tr>
                  ) : (
                    data.billerAttempts.map((a) => (
                      <tr key={a.attemptId}>
                        <td className="tnum">#{a.attemptNumber}</td>
                        <td>
                          <StatusPill label={a.outcome} />
                        </td>
                        <td className="mono">{a.billerTransactionId ?? '—'}</td>
                        <td className="mono" style={{ color: a.errorCode ? 'var(--color-ruby)' : undefined }}>
                          {a.errorCode ?? '—'}
                        </td>
                        <td className="caption">{formatUtcTimestamp(a.attemptedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ledger Entries */}
          <div className="card-dashboard stack-md">
            <div className="row-gap">
              <Database size={18} color="#533afd" />
              <h3 className="heading-lg">Wallet Ledger Entries ({data.ledgerEntries.length})</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Entry Type</th>
                    <th>Reference Code</th>
                    <th className="text-right">Amount</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ledgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
                        Zero ledger entries created for this payment.
                      </td>
                    </tr>
                  ) : (
                    data.ledgerEntries.map((entry) => (
                      <tr key={entry.entryId}>
                        <td>
                          <StatusPill label={entry.entryType} />
                        </td>
                        <td className="mono">{entry.referenceCode}</td>
                        <td className="text-right body-tabular">
                          <Money amount={entry.amount} signed />
                        </td>
                        <td className="caption">{formatUtcTimestamp(entry.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notifications & Audit Timeline side by side */}
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card-dashboard stack-md">
              <div className="row-gap">
                <Bell size={18} color="#533afd" />
                <h3 className="heading-lg">Notifications ({data.notifications.length})</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Channel</th>
                      <th>Recipient</th>
                      <th>Status</th>
                      <th>Retries</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.notifications.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--color-ink-mute)' }}>
                          No notifications dispatched yet.
                        </td>
                      </tr>
                    ) : (
                      data.notifications.map((n) => (
                        <tr key={n.notificationId}>
                          <td>{n.channel}</td>
                          <td className="mono caption">{n.recipientAddress}</td>
                          <td>
                            <StatusPill label={n.status} />
                          </td>
                          <td className="tnum">{n.retryCount}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-dashboard stack-md">
              <div className="row-gap">
                <Clock size={18} color="#533afd" />
                <h3 className="heading-lg">State &amp; Audit Timeline ({data.stateTimeline.length})</h3>
              </div>
              <div className="stack-sm">
                {data.stateTimeline.length === 0 ? (
                  <p className="caption" style={{ color: 'var(--color-ink-mute)' }}>
                    No audit timeline entries recorded.
                  </p>
                ) : (
                  data.stateTimeline.map((evt) => (
                    <div
                      key={evt.auditId}
                      style={{
                        border: '1px solid var(--color-hairline)',
                        borderRadius: 'var(--radius-md)',
                        padding: 12,
                        backgroundColor: 'var(--color-canvas-soft)',
                      }}
                      className="stack-sm"
                    >
                      <div className="row-between">
                        <span style={{ fontWeight: 500, fontSize: 13 }}>{evt.actionType}</span>
                        <StatusPill label={evt.actorRole} />
                      </div>
                      {evt.reason && <div className="caption">{evt.reason}</div>}
                      <div className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                        {formatUtcTimestamp(evt.createdAt)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
