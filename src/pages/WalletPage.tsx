import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  ReceiptText,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import type {
  PaginatedWalletHistory,
  RefundRequestResponse,
  WalletBalance,
  WalletTransactionItem,
} from '../api/types';
import {
  AlertBox,
  formatUtcTimestamp,
  Modal,
  Money,
  PageHeader,
  StatusPill,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';

function computeTotal(avail: string, held: string): string {
  const a = Number(avail) || 0;
  const b = Number(held) || 0;
  return (a + b).toFixed(2);
}

export function WalletPage() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [history, setHistory] = useState<PaginatedWalletHistory | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // FR-27 Refund Modal state
  const [refundTarget, setRefundTarget] = useState<WalletTransactionItem | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refundResult, setRefundResult] = useState<RefundRequestResponse | null>(null);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bal, tx] = await Promise.all([
        api.getMyBalance(),
        api.getMyTransactions(page, pageSize),
      ]);
      setBalance(bal);
      setHistory(tx);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  async function copyValue(val: string, label: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedText(label);
      setTimeout(() => setCopiedText(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function submitRefund(e: FormEvent) {
    e.preventDefault();
    if (!refundTarget?.triggerId) return;
    setRefundBusy(true);
    setRefundError(null);
    try {
      const res = await api.requestRefund(refundTarget.triggerId, refundReason.trim());
      setRefundResult(res);
    } catch (err) {
      setRefundError(err instanceof ApiError ? err.message : 'Refund request failed');
    } finally {
      setRefundBusy(false);
    }
  }

  const dailyLimit =
    user?.role === 'Agent' || user?.verificationLevel === 'Verified' ? '30000.00' : '5000.00';

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow={user?.role === 'Agent' ? 'Agent Funding Wallet' : 'EGP Digital Wallet'}
        title="Wallet & Append-Only Ledger"
        subtitle="Balances are computed dynamically from immutable EGP ledger entries using exact DECIMAL(19,2) arithmetic."
        action={
          <div className="row-gap">
            <Link to="/app/topup" className="btn btn-secondary btn-sm">
              <CreditCard size={15} /> {user?.role === 'Agent' ? 'Agent Cash Top-Up' : 'Top Up Wallet'}
            </Link>
            <Link to="/app/pay" className="btn btn-primary-pill btn-sm">
              <ReceiptText size={15} /> Pay Utility Bill
            </Link>
          </div>
        }
      />

      {user?.isBlocked && (
        <AlertBox variant="warn" title="Account currently restricted">
          Your account is currently blocked{user.blockedUntil ? ` until ${formatUtcTimestamp(user.blockedUntil)}` : ' manually by Support'}.
          Read-only access to balances and transaction history remains available, while outgoing payments and top-ups are blocked.
        </AlertBox>
      )}

      {error && (
        <AlertBox variant="error" title="Could not load wallet">
          {error}
        </AlertBox>
      )}

      {copiedText && (
        <AlertBox variant="info" onClose={() => setCopiedText(null)}>
          Copied {copiedText} to clipboard.
        </AlertBox>
      )}

      {/* KPI Balance Cards */}
      <div className="grid-4">
        <div
          className="card-dashboard"
          style={{
            backgroundColor: 'var(--color-brand-dark-900)',
            color: '#ffffff',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <div className="micro-cap" style={{ color: 'var(--color-primary-subdued)' }}>
            AVAILABLE BALANCE
          </div>
          <div className="display-md tnum" style={{ marginTop: 10, color: '#ffffff' }}>
            {balance ? <Money amount={balance.availableBalance} currency={balance.currency} /> : '—'}
          </div>
          <div className="micro" style={{ color: 'rgba(255,255,255,0.68)', marginTop: 10 }}>
            Immediately spendable
          </div>
        </div>

        <div className="card-dashboard">
          <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
            HELD BALANCE
          </div>
          <div className="display-md tnum" style={{ marginTop: 10 }}>
            {balance ? <Money amount={balance.heldBalance} currency={balance.currency} /> : '—'}
          </div>
          <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
            Locked for in-flight / Unknown payments
          </div>
        </div>

        <div className="card-dashboard">
          <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
            TOTAL LEDGER VALUE
          </div>
          <div className="display-md tnum" style={{ marginTop: 10 }}>
            {balance ? (
              <Money
                amount={balance.totalBalance ?? computeTotal(balance.availableBalance, balance.heldBalance)}
                currency={balance.currency}
              />
            ) : (
              '—'
            )}
          </div>
          <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
            Available + Held EGP
          </div>
        </div>

        <div className="card-dashboard">
          <div className="micro-cap" style={{ color: 'var(--color-ink-mute)' }}>
            DAILY PAYMENT CAP ({user?.verificationLevel})
          </div>
          <div className="display-md tnum" style={{ marginTop: 10 }}>
            <Money amount={dailyLimit} />
          </div>
          <div className="micro" style={{ color: 'var(--color-ink-mute)', marginTop: 10 }}>
            Single payment: 5.00 – 10,000.00 EGP
          </div>
        </div>
      </div>

      {/* Identifiers Strip (useful for Agent Cash Top-Up & Admin Verification testing) */}
      {user && balance && (
        <div
          className="card-dashboard row-between"
          style={{ padding: '14px 20px', backgroundColor: 'var(--color-canvas)' }}
        >
          <div className="row-gap caption">
            <span style={{ color: 'var(--color-ink-mute)' }}>User UUID:</span>
            <code className="mono">{user.userId}</code>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '4px 10px', minHeight: 28, fontSize: 12 }}
              onClick={() => void copyValue(user.userId, 'User UUID')}
            >
              <Copy size={12} /> Copy
            </button>
          </div>
          <div className="row-gap caption">
            <span style={{ color: 'var(--color-ink-mute)' }}>Wallet UUID:</span>
            <code className="mono">{balance.walletId}</code>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '4px 10px', minHeight: 28, fontSize: 12 }}
              onClick={() => void copyValue(balance.walletId, 'Wallet UUID')}
            >
              <Copy size={12} /> Copy
            </button>
          </div>
        </div>
      )}

      {/* Transaction History Table */}
      <div className="card-dashboard stack-md">
        <div className="row-between">
          <div>
            <h2 className="heading-lg">Transaction & Ledger History</h2>
            <p className="caption" style={{ color: 'var(--color-ink-mute)', margin: '4px 0 0' }}>
              Unified view of top-ups, bill payments, fees, commissions, refunds, and rejected attempts.
            </p>
          </div>

          <div className="row-gap">
            <select
              aria-label="Rows per page"
              className="select-input"
              style={{ width: 'auto', minHeight: 36, fontSize: 13 }}
              value={pageSize}
              onChange={(e) => {
                setPage(1);
                setPageSize(Number(e.target.value));
              }}
            >
              {[10, 15, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void loadWallet()}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reference</th>
                <th>Type / Biller</th>
                <th>Status</th>
                <th className="text-right">Bill</th>
                <th className="text-right">Fee</th>
                <th className="text-right">Total / Delta</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--color-ink-mute)' }}>
                    Loading ledger entries…
                  </td>
                </tr>
              ) : !history || history.items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--color-ink-mute)' }}>
                    No transactions recorded yet. Top up your wallet or pay your first utility bill to see immutable ledger entries here.
                  </td>
                </tr>
              ) : (
                history.items.map((item) => {
                  const canRequestRefund =
                    item.status === 'Completed' &&
                    Boolean(item.triggerId) &&
                    item.referenceCode.toUpperCase().startsWith('PAY-');

                  return (
                    <tr key={`${item.recordType}-${item.entryId}`}>
                      <td className="caption" style={{ whiteSpace: 'nowrap', color: 'var(--color-ink-mute)' }}>
                        {formatUtcTimestamp(item.createdAt)}
                      </td>
                      <td>
                        <div className="row-gap" style={{ gap: 6 }}>
                          <span className="mono" style={{ fontSize: 13 }}>
                            {item.referenceCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyValue(item.referenceCode, item.referenceCode)}
                            title="Copy reference"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-ink-mute)',
                              cursor: 'pointer',
                              padding: 2,
                            }}
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 400 }}>{item.billerName ?? item.transactionType}</div>
                        <div className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                          {item.transactionType}
                          {item.sourceType ? ` · ${item.sourceType}` : ''}
                        </div>
                        {item.failureReason && (
                          <div className="micro" style={{ color: 'var(--color-ruby)', marginTop: 2 }}>
                            {item.failureReason}
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusPill label={item.status} />
                      </td>
                      <td className="text-right body-tabular">
                        <Money amount={item.billAmount} />
                      </td>
                      <td className="text-right body-tabular">
                        <Money amount={item.serviceFee} />
                      </td>
                      <td className="text-right body-tabular" style={{ fontWeight: 400 }}>
                        <Money
                          amount={item.ledgerAmount ?? item.totalAmount}
                          signed={item.ledgerAmount !== null}
                        />
                      </td>
                      <td className="text-right">
                        {canRequestRefund ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ fontSize: 12, padding: '5px 12px', minHeight: 30 }}
                            onClick={() => {
                              setRefundTarget(item);
                              setRefundReason('');
                              setRefundError(null);
                              setRefundResult(null);
                            }}
                          >
                            <RotateCcw size={12} /> Refund
                          </button>
                        ) : (
                          <span className="micro" style={{ color: 'var(--color-ink-mute)' }}>
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {history && history.pagination.totalItems > 0 && (
          <div className="row-between caption" style={{ color: 'var(--color-ink-mute)' }}>
            <span className="tnum">
              Page {history.pagination.page} of {history.pagination.totalPages} ·{' '}
              {history.pagination.totalItems} total entries
            </span>
            <div className="row-gap">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!history.pagination.hasPreviousPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!history.pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FR-27 Post-Completion Refund Request Modal */}
      {refundTarget && (
        <Modal
          title="Request Post-Completion Refund"
          subtitle={`Payment ${refundTarget.referenceCode} · ${refundTarget.billerName ?? 'Utility Bill'}`}
          onClose={() => setRefundTarget(null)}
        >
          {refundResult ? (
            <div className="stack-md">
              <AlertBox variant="success" title="Refund request submitted for Support review">
                Your payment remains Completed until a Support Employee approves the reversal.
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
                  <div className="row-gap" style={{ gap: 6 }}>
                    <code className="mono">{refundResult.refundRequestId}</code>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '3px 8px', minHeight: 26, fontSize: 11 }}
                      onClick={() => void copyValue(refundResult.refundRequestId, 'Refund Request ID')}
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Status</span>
                  <StatusPill label={refundResult.status} />
                </div>
                <div className="row-between">
                  <span style={{ color: 'var(--color-ink-mute)' }}>Payment UUID</span>
                  <code className="mono">{refundResult.paymentId}</code>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary-pill"
                onClick={() => setRefundTarget(null)}
                style={{ width: '100%' }}
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={submitRefund} className="stack-md">
              <div
                style={{
                  backgroundColor: 'var(--color-canvas-soft)',
                  borderRadius: 'var(--radius-md)',
                  padding: 14,
                }}
                className="row-between caption"
              >
                <span>Total Paid</span>
                <Money amount={refundTarget.totalAmount} />
              </div>

              {refundError && <AlertBox variant="error">{refundError}</AlertBox>}

              <div className="field">
                <label className="field-label" htmlFor="refund-reason">
                  Reason for refund request (mandatory)
                </label>
                <textarea
                  id="refund-reason"
                  className="textarea-input"
                  placeholder="Explain the billing error or duplicate meter payment for Support review..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  required
                  maxLength={1000}
                />
              </div>

              <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setRefundTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary-pill btn-sm" disabled={refundBusy}>
                  {refundBusy ? 'Submitting…' : 'Submit Refund Request'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
